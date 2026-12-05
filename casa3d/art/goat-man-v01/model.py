"""Goat-man v01 · procedural geometry, UV islands and painted atlas.

Units are metres. Blender axes: +Z up, the figure looks towards -Y and his
left side is +X (after export: glTF +Y up, facing +Z). Every part is a loft
P(s, t) sampled on a grid. The same parameters place the vertices, address the
UV island and drive the brushes that paint the atlas, so painted marks stay
registered with the sculpted relief.
"""

from math import cos, pi, sin, sqrt, tau
from pathlib import Path

import bmesh
import bpy
import numpy as np
import OpenImageIO as oiio
from mathutils import Vector
from mathutils.bvhtree import BVHTree

HERE = Path(__file__).resolve().parent
ATLAS = 1024
PAD = 3
HEAD_PIVOT = np.array((0.0, 0.005, 1.585))
HEAD_TILT = 0.45

# Islands in atlas pixels (x0, y0, x1, y1), y measured upwards like UV v.
ISLANDS = {
    "head": (0, 384, 640, 1024),
    "horn": (640, 640, 832, 1024),
    "ear": (832, 832, 1024, 1024),
    "eye": (832, 736, 928, 832),
    "lid": (928, 736, 1024, 832),
    "beard": (832, 640, 1024, 736),
    "neck": (640, 384, 896, 640),
    "shoe": (896, 384, 1024, 640),
    "torso": (0, 0, 448, 384),
    "sleeve": (448, 192, 576, 384),
    "arm": (448, 0, 576, 192),
    "palm": (576, 0, 704, 128),
    "finger": (576, 128, 704, 384),
    "leg": (704, 0, 1024, 384),
}


def rgb(hex_value):
    return np.array([int(hex_value[i:i + 2], 16) / 255 for i in (0, 2, 4)])


FUR = rgb("F2EEE6")
MUZZLE = rgb("D8B9B4")
NOSTRIL = rgb("3A2424")
LIP = rgb("7A5C5A")
MOUTH = rgb("241616")
PINK = rgb("E8A9A6")
HORN_BASE, HORN_MID, HORN_TIP = rgb("8E826C"), rgb("D2C5A6"), rgb("E8DFC8")
SKIN, SKIN_SHADE = rgb("C8987A"), rgb("A87560")
SHIRT = rgb("1E1F23")
NAVY = rgb("262D3B")
OCHRE = rgb("C98E37")
SHOE, SOLE = rgb("1E1C1C"), rgb("57524B")
IRIS_IN, IRIS_OUT = rgb("F4C344"), rgb("B57418")


# ---------------------------------------------------------------- utilities

def ss(e0, e1, x):
    t = np.clip((np.asarray(x, float) - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def unit(v):
    v = np.asarray(v, float)
    return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)


def mix(a, b, t):
    t = np.asarray(t, float)[..., None]
    return a * (1 - t) + b * t


def gauss(P, c, r):
    return np.exp(-np.sum((P - c) ** 2, -1) / r ** 2)


def ring(P, c, radius, sigma):
    return np.exp(-((np.linalg.norm(P - c, axis=-1) - radius) / sigma) ** 2)


def aniso(P, c, axis, length, width):
    d = P - c
    a = d @ unit(axis)
    rest = np.sum(d * d, -1) - a * a
    return np.exp(-a * a / length ** 2 - rest / width ** 2)


def curve(keys):
    """Monotone cubic (Fritsch-Carlson) through (x, y) keys, vectorised."""
    keys = sorted(keys)
    x = np.array([k[0] for k in keys], float)
    y = np.array([k[1] for k in keys], float)
    h = np.diff(x)
    d = np.diff(y) / h
    m = np.empty_like(y)
    m[0], m[-1] = d[0], d[-1]
    m[1:-1] = np.where(d[:-1] * d[1:] > 0, (d[:-1] + d[1:]) / 2, 0)
    for k in range(len(d)):
        if d[k] == 0:
            m[k] = m[k + 1] = 0
            continue
        a, b = m[k] / d[k], m[k + 1] / d[k]
        if a * a + b * b > 9:
            s = 3 / sqrt(a * a + b * b)
            m[k], m[k + 1] = s * a * d[k], s * b * d[k]

    def f(q):
        q = np.clip(np.asarray(q, float), x[0], x[-1])
        k = np.clip(np.searchsorted(x, q) - 1, 0, len(h) - 1)
        t = (q - x[k]) / h[k]
        t2, t3 = t * t, t * t * t
        return ((2 * t3 - 3 * t2 + 1) * y[k] + (t3 - 2 * t2 + t) * h[k] * m[k]
                + (-2 * t3 + 3 * t2) * y[k + 1] + (t3 - t2) * h[k] * m[k + 1])
    return f


def noise(shape, sy, sx, seed):
    """Unit-variance noise blurred along v (sy) and u (sx), wrapping."""
    n = np.random.default_rng(seed).standard_normal(shape)
    fy = np.fft.fftfreq(shape[0])[:, None]
    fx = np.fft.fftfreq(shape[1])[None, :]
    g = np.exp(-2 * pi * pi * ((sy * fy) ** 2 + (sx * fx) ** 2))
    out = np.real(np.fft.ifft2(np.fft.fft2(n) * g))
    return out / (out.std() + 1e-9)


def polyline(points, samples=48):
    """Catmull-Rom through points, returned as an arc-length parametrised path."""
    P = [np.asarray(p, float) for p in points]
    P = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]
    dense = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1:i + 3]
        for t in np.linspace(0, 1, samples, endpoint=False):
            dense.append(.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t
                               + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    dense.append(P[-2])
    dense = np.array(dense)
    L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(dense, axis=0), axis=1))])
    knots = L[::samples] / L[-1]

    def at(t):
        d = np.clip(np.asarray(t, float), 0, 1) * L[-1]
        return np.stack([np.interp(d, L, dense[:, k]) for k in range(3)], -1)
    return at, knots, L[-1]


def transport(points, reference):
    """Tangents and a twist-free normal along a sequence of ring centres."""
    P = np.asarray(points, float)
    T = np.gradient(P, axis=0)
    T = unit(T)
    N = np.empty_like(P)
    n = unit(np.asarray(reference, float) - T[0] * np.dot(reference, T[0]))
    for i in range(len(P)):
        n = unit(n - T[i] * np.dot(n, T[i]))
        N[i] = n
    return T, N, np.cross(T, N)


def clean(weights):
    weights = {k: v for k, v in weights.items() if v > 1e-4}
    total = sum(weights.values())
    return {k: v / total for k, v in weights.items()}


def blend(a, b, t):
    t = float(np.clip(t, 0, 1))
    return clean({a: 1 - t, b: t}) if a != b else {a: 1.0}


# ------------------------------------------------------------------ builder

class Builder:
    def __init__(self):
        self.co, self.weights, self.ao = [], [], []
        self.faces, self.uvs = [], []
        self.painters = {}
        self.parts = {}
        self.joints = {}

    def _vert(self, p, w, ao):
        self.co.append(tuple(float(c) for c in p))
        self.weights.append(w)
        self.ao.append(ao)
        return len(self.co) - 1

    def loft(self, name, P, island, weights, s=None, caps=(True, True), ao=1.0,
             uv=None, wrap_s=False):
        P = np.asarray(P, float)
        ns, nt, _ = P.shape
        s = np.linspace(0, 1, ns + wrap_s) if s is None else np.asarray(s, float)
        t = np.linspace(0, 1, nt + 1)
        x0, y0, x1, y1 = ISLANDS[island]
        U = (x0 + PAD + t * (x1 - x0 - 2 * PAD)) / ATLAS
        V = (y0 + PAD + s * (y1 - y0 - 2 * PAD)) / ATLAS

        def weight(i, p):
            if callable(weights):
                return clean(weights(p))
            return clean(weights[i] if isinstance(weights, list) else weights)

        def mapped(k):
            a, b = uv(np.array(self.co[k]))
            return ((x0 + PAD + a * (x1 - x0 - 2 * PAD)) / ATLAS,
                    (y0 + PAD + b * (y1 - y0 - 2 * PAD)) / ATLAS)

        first, tris = len(self.co), 0
        ids = np.empty((ns, nt), int)
        for i in range(ns):
            if not wrap_s and ((i == 0 and caps[0]) or (i == ns - 1 and caps[1])):
                c = P[i].mean(0)
                ids[i] = self._vert(c, weight(i, c), ao)
            else:
                for j in range(nt):
                    ids[i, j] = self._vert(P[i, j], weight(i, P[i, j]), ao)
        for i in range(ns if wrap_s else ns - 1):
            i2 = (i + 1) % ns
            for j in range(nt):
                j2 = (j + 1) % nt
                a, b, c, d = ids[i, j], ids[i, j2], ids[i2, j2], ids[i2, j]
                ua, ub, va, vb = U[j], U[j + 1], V[i], V[i + 1]
                if not wrap_s and i == 0 and caps[0]:
                    face, corners = (a, c, d), ((.5 * (ua + ub), va), (ub, vb), (ua, vb))
                elif not wrap_s and i == ns - 2 and caps[1]:
                    face, corners = (a, b, c), ((ua, va), (ub, va), (.5 * (ua + ub), vb))
                else:
                    face, corners = (a, b, c, d), ((ua, va), (ub, va), (ub, vb), (ua, vb))
                if uv is not None:
                    corners = tuple(mapped(k) for k in face)
                self.faces.append(face)
                self.uvs.append(corners)
                tris += len(face) - 2
        old = self.parts.get(name, (0, 0))
        self.parts[name] = (old[0] + len(self.co) - first, old[1] + tris)

    def painter(self, island):
        def register(fn):
            self.painters[island] = fn
            return fn
        return register


# --------------------------------------------------------------------- head

class Head:
    """Goat skull in a head frame: origin at the atlas joint, muzzle along -y.

    The frame is pitched nose-down by HEAD_TILT and placed on HEAD_PIVOT."""
    YB, CB = .045, .028        # cranium: cap base and depth of the occiput
    YN, CN = -.180, .030       # muzzle: cap base and depth of the nose
    SB, SN = .14, .90

    def __init__(self):
        self.zt = curve([(.045, .104), (.025, .128), (.005, .137), (-.02, .134), (-.045, .124),
                         (-.075, .110), (-.11, .097), (-.145, .088), (-.168, .082), (-.18, .078)])
        self.zb = curve([(.045, -.006), (.025, -.024), (0, -.035), (-.04, -.034), (-.08, -.024),
                         (-.12, -.010), (-.15, -.002), (-.168, .004), (-.18, .010)])
        self.w = curve([(.045, .060), (.025, .070), (0, .075), (-.025, .077), (-.05, .068),
                        (-.08, .055), (-.12, .045), (-.155, .038), (-.18, .035)])
        self.mid = curve([(.045, .52), (0, .52), (-.06, .46), (-.12, .42), (-.18, .42)])
        self.ktop = curve([(.045, 0), (-.03, .02), (-.07, .14), (-.12, .20), (-.18, .18)])
        self.kbot = curve([(.045, .10), (0, .22), (-.06, .32), (-.12, .28), (-.18, .16)])
        self.exp = curve([(.045, 2.0), (-.02, 2.2), (-.10, 2.5), (-.18, 2.4)])
        c, s = cos(HEAD_TILT), sin(HEAD_TILT)
        self.R = np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
        self.eye_param = {side: (self.s_of_y(-.035), side * 1.12) for side in (1, -1)}
        self.eye = {k: self.local(*v) for k, v in self.eye_param.items()}
        self.horn_param = {side: (self.s_of_y(.018), side * .27) for side in (1, -1)}
        self.horn = {k: self.local(*v) for k, v in self.horn_param.items()}
        self.ear_param = {side: (self.s_of_y(.036), side * 1.20) for side in (1, -1)}
        self.nostril = {side: self.local(.97, side * .62) for side in (1, -1)}
        self.cheek = {side: self.local(self.s_of_y(-.005), side * 2.05) for side in (1, -1)}
        self.crest = {side: self.local(self.s_of_y(-.07), side * 1.55) for side in (1, -1)}
        self.fossa = {side: self.local(self.s_of_y(-.08), side * 1.2) for side in (1, -1)}
        self.jaw = {side: self.local(self.s_of_y(.005), side * 2.55) for side in (1, -1)}
        self.chin = self.local(self.s_of_y(-.158), pi)

    def axial(self, s):
        s = np.asarray(s, float)
        back = np.clip(s / self.SB, 0, 1) * pi / 2
        nose = np.clip((1 - s) / (1 - self.SN), 0, 1) * pi / 2
        core = self.YB + (s - self.SB) / (self.SN - self.SB) * (self.YN - self.YB)
        y = np.where(s < self.SB, self.YB + self.CB * np.cos(back),
                     np.where(s > self.SN, self.YN - self.CN * np.cos(nose), core))
        f = np.where(s < self.SB, np.sin(back), np.where(s > self.SN, np.sin(nose) ** .55, 1.0))
        return y, f

    def s_of_y(self, y):
        return self.SB + (self.YB - y) / (self.YB - self.YN) * (self.SN - self.SB)

    def local(self, s, th):
        s, th = np.broadcast_arrays(np.asarray(s, float), np.asarray(th, float))
        y, f = self.axial(s)
        yc = np.clip(y, self.YN, self.YB)
        zt, zb, w, e = self.zt(yc), self.zb(yc), self.w(yc), self.exp(yc)
        zm = zb + self.mid(yc) * (zt - zb)
        sn, cs = np.sin(th), np.cos(th)
        S = np.sign(sn) * np.abs(sn) ** (2 / e)
        C = np.abs(cs) ** (2 / e)
        narrow = (1 - self.ktop(yc) * np.clip(cs, 0, None) ** 1.5
                  - self.kbot(yc) * np.clip(-cs, 0, None) ** 1.5)
        x = f * w * S * narrow
        z = np.where(cs >= 0, zm + f * (zt - zm) * C, zm - f * (zm - zb) * C)
        return np.stack([x, y, z], -1)

    def normal(self, s, th):
        e = 1e-4
        ds = self.local(s + e, th) - self.local(s - e, th)
        dt = self.local(s, th + e) - self.local(s, th - e)
        n = unit(np.cross(dt, ds))
        p = self.local(s, th)
        return n if np.dot(n, p - np.array((0, p[1], .05))) > 0 else -n

    def world(self, p):
        return HEAD_PIVOT + np.asarray(p, float) @ self.R.T

    @staticmethod
    def mouth_z(y):
        return .018 + .008 * np.clip((np.asarray(y) + .115) / -.08, 0, 1)

    def relief(self, P):
        x, y, z = P[..., 0], P[..., 1], P[..., 2]
        d = np.zeros(x.shape)
        for side in (1, -1):
            E = self.eye[side]
            d += -.003 * gauss(P, E, .017)
            d += .005 * ring(P, E, .023, .006) * (1 + .9 * np.clip((z - E[2]) / .02, 0, 1))
            d += .004 * gauss(P, E + np.array([-side * .004, .004, .017]), .016)
            d += .004 * gauss(P, self.horn[side], .02)
            d += .005 * gauss(P, self.cheek[side], .03)
            d += .003 * aniso(P, self.crest[side], (0, 1, 0), .03, .01)
            d += -.002 * gauss(P, self.fossa[side], .014)
            d += .003 * gauss(P, self.jaw[side], .02)
            N = self.nostril[side]
            d += -.006 * aniso(P, N, (side * .55, 0, .83), .011, .003)
            d += .002 * gauss(P, N + np.array([side * .006, 0, .002]), .006)
        zm = self.mouth_z(y)
        d += -.0035 * np.exp(-((z - zm) / .0035) ** 2) * ss(-.115, -.133, y)
        d += .0025 * np.exp(-((z - zm - .008) / .006) ** 2) * ss(-.155, -.18, y)
        d += -.0035 * ss(zm, zm - .012, z) * ss(-.175, -.205, y)
        d += (-.003 * np.exp(-(x / .0028) ** 2) * ss(zm, zm + .004, z) * ss(zm + .026, zm + .02, z)
              * ss(-.19, -.20, y))
        d += .002 * np.exp(-(x / .012) ** 2) * ss(-.06, -.08, y) * ss(-.175, -.155, y) * (z > zm + .02)
        d += .003 * gauss(P, self.chin, .012)
        return d

    def build(self, B):
        s = np.concatenate([np.linspace(0, self.SB, 6, endpoint=False),
                            np.linspace(self.SB, self.SN, 29, endpoint=False),
                            np.linspace(self.SN, 1, 9)])
        th = -pi + tau * np.arange(40) / 40
        S, TH = np.meshgrid(s, th, indexing="ij")
        P = self.local(S, TH)
        dS = np.gradient(P, axis=0)
        dT = np.roll(P, -1, axis=1) - np.roll(P, 1, axis=1)
        n = unit(np.cross(dT, dS))
        centre = np.stack([np.zeros_like(S), P[..., 1], np.full_like(S, .05)], -1)
        n *= np.sign(np.sum(n * (P - centre)))
        n[np.linalg.norm(dT, axis=-1) < 1e-9] = 0
        P = P + self.relief(P)[..., None] * n
        B.loft("head", self.world(P), "head", {"head": 1}, s=s)
        self.eyes(B)
        for side in (1, -1):
            self.horn_mesh(B, side)
            self.ear_mesh(B, side)
        self.beard_mesh(B)
        B.painter("head")(self.paint)
        B.painter("eye")(paint_eye)
        B.painter("lid")(paint_lid)
        B.painter("horn")(paint_horn)
        B.painter("ear")(paint_ear)
        B.painter("beard")(paint_beard)

    # -- eyes: an eyeball per side framed by a lid torus; pupils stay level.
    def eyes(self, B):
        r = .018
        for side in (1, -1):
            s_e, t_e = self.eye_param[side]
            S = self.eye[side]
            g = unit(self.normal(s_e, t_e) + np.array([0, -.55, .08]))
            c = self.world(S - g * (r - .005))
            gw = unit(self.R @ g)
            up = unit(np.array([0, 0, 1.0]) - gw * gw[2])
            right = np.cross(up, gw)
            phi = np.linspace(0, pi, 8)
            chi = tau * np.arange(10) / 10
            PH, CH = np.meshgrid(phi, chi, indexing="ij")
            P = (c + r * (gw * np.cos(PH)[..., None]
                          + (right * np.cos(CH)[..., None] + up * np.sin(CH)[..., None])
                          * np.sin(PH)[..., None]))
            B.loft("eyes", P, "eye", {"head": 1}, ao=.3,
                   uv=lambda p, c=c, right=right, up=up: (.5 + .5 * np.dot(p - c, right) / r,
                                                           .5 + .5 * np.dot(p - c, up) / r))
            front = 1 if np.dot(right, (0, -1, 0)) > 0 else -1
            rho = -front * .12
            psi = tau * np.arange(16) / 16
            a = .0138 * np.cos(psi)
            b = np.where(np.sin(psi) > 0, .0098, .0086) * np.sin(psi)
            a, b = a * cos(rho) - b * sin(rho), a * sin(rho) + b * cos(rho)
            rl = r + .0008
            q = (c + right * a[:, None] + up * b[:, None]
                 + gw * np.sqrt(np.clip(rl * rl - a * a - b * b, 0, None))[:, None])
            T = unit(np.roll(q, -1, 0) - np.roll(q, 1, 0))
            N = unit(q - c)
            O = unit(np.cross(T, N))
            O *= np.sign(np.sum(O * (q - (c + gw * r)), -1))[:, None]
            thick = .0038 + .0007 * np.sin(psi)
            ch = tau * np.arange(5) / 5
            P = q[:, None] + thick[:, None, None] * (N[:, None] * np.cos(ch)[None, :, None]
                                                     + O[:, None] * np.sin(ch)[None, :, None])
            B.loft("eyes", P, "lid", {"head": 1}, ao=.6, wrap_s=True)

    def horn_mesh(self, B, side):
        s_h, t_h = self.horn_param[side]
        nrm = self.normal(s_h, t_h)
        base = self.world(self.horn[side] - nrm * .012)
        L, steps = .28, 240
        pts, p = [base], base.copy()
        for k in range(steps):
            t = (k + .5) / steps
            beta = .35 + 1.55 * t ** 1.1
            d = unit(np.array([side * (.16 + .30 * t), sin(beta), cos(beta)]))
            p = p + d * L / steps
            pts.append(p)
        pts = np.array(pts)
        ts = np.array([0.0] + [.04 + .84 * i / 22 for i in range(23)] + [.91, .95, .98, 1.0])
        centres = pts[np.round(ts * steps).astype(int)]
        centres[0] = base - unit(pts[3] - pts[0]) * .008
        T, N, Bn = transport(centres, np.array([-side, 0, 0.0]))
        chi = tau * np.arange(8) / 8
        rows = []
        for i, t in enumerate(ts):
            r = .022 * (1 - .9 * t ** 1.05) * (1 + .07 * horn_ridge(t))
            off = (N[i] * (.80 * r * np.cos(chi))[:, None]
                   + Bn[i] * (r * np.sin(chi) * (1 + .12 * np.clip(np.sin(chi), 0, None)))[:, None])
            rows.append(centres[i] + off)
        B.loft("horns", np.array(rows), "horn", {"head": 1}, s=ts)

    def ear_mesh(self, B, side):
        s_e, t_e = self.ear_param[side]
        base = self.world(self.local(s_e, t_e) - self.normal(s_e, t_e) * .008)
        d0 = unit(np.array([side * 1.0, .28, -.22]))
        L, steps = .13, 130
        pts, p = [base], base.copy()
        for k in range(steps):
            t = (k + .5) / steps
            p = p + unit(d0 + np.array([0, .10, -.85]) * t) * L / steps
            pts.append(p)
        pts = np.array(pts)
        ts = np.array([0, .04, .10, .18, .27, .36, .45, .55, .64, .73, .81, .88, .94, 1.0])
        centres = pts[np.round(ts * steps).astype(int)]
        width = curve([(0, .011), (.1, .016), (.3, .025), (.5, .028), (.7, .024), (.85, .016), (1, .001)])
        cup = curve([(0, 0), (.15, .004), (.35, .011), (.6, .010), (.85, .005), (1, 0)])
        tb = curve([(0, .009), (.2, .007), (.5, .0055), (.8, .004), (1, .002)])
        ti = curve([(0, -.009), (.12, -.002), (.25, .002), (.5, .002), (.8, .0015), (1, .001)])
        open_dir = unit(np.array([0, -1, -.25]))
        T = unit(np.gradient(centres, axis=0))
        phi = tau * np.arange(14) / 14
        cp, sp = np.cos(phi), np.sin(phi)
        rows = []
        for i, t in enumerate(ts):
            bdir = unit(open_dir - T[i] * np.dot(open_dir, T[i]))
            adir = unit(np.cross(T[i], bdir))
            a = width(t) * cp
            b = cup(t) * cp * cp - np.where(sp > 0, tb(t), ti(t)) * np.abs(sp)
            rows.append(centres[i] + adir * a[:, None] + bdir * b[:, None])
        name = "ear." + ("L" if side > 0 else "R")
        weights = [blend("head", name, ss(.04, .22, t)) for t in ts]
        B.loft("ears", np.array(rows), "ear", weights, s=ts)
        B.joints[name] = (tuple(base), tuple(pts[int(.7 * steps)]), "head")

    def beard_mesh(self, B):
        s_b = self.s_of_y(-.145)
        root = self.world(self.local(s_b, pi) - self.normal(s_b, pi) * .007)
        width = curve([(0, .008), (.12, .014), (.4, .014), (.7, .011), (.88, .007), (1, .0025)])
        ts = np.array([0, .07, .18, .32, .46, .60, .74, .87, 1.0])
        chi = tau * np.arange(7) / 7
        for k, (dx, dy, L, w0) in enumerate(((0, -.004, .074, 1.0), (.013, .005, .058, .85),
                                              (-.013, .005, .061, .85))):
            start = root + np.array([dx, dy, 0])
            steps = 60
            pts, p = [start], start.copy()
            for i in range(steps):
                t = (i + .5) / steps
                p = p + unit(np.array([dx / .013 * .10 * t, -.20 - .12 * t, -1])) * L / steps
                pts.append(p)
            pts = np.array(pts)
            centres = pts[np.round(ts * steps).astype(int)]
            T, N, Bn = transport(centres, np.array([1.0, 0, 0]))
            rows = []
            for i, t in enumerate(ts):
                a = w0 * width(t)
                lobes = 1 + .22 * np.sin(3 * chi + 2.5 * t + k) * ss(.2, .7, t)
                rows.append(centres[i] + N[i] * (a * np.cos(chi) * lobes)[:, None]
                            + Bn[i] * (.62 * a * np.sin(chi) * lobes)[:, None])
            B.loft("beard", np.array(rows), "beard", {"head": 1}, s=ts)

    def paint(self, T, S):
        th = tau * T - pi
        P = self.local(S, th)
        x, y, z = P[..., 0], P[..., 1], P[..., 2]
        shape = T.shape
        strands = .65 * noise(shape, 9, .7, 11) + .35 * noise(shape, 3, .5, 12)
        col = FUR * (1 + .05 * strands)[..., None]
        col = mix(col, col * np.array([.84, .86, .90]), .55 * ss(0, -.9, np.cos(th)))
        lines = np.clip(-noise(shape, 6, .45, 13) - 1.3, 0, 1)
        col *= (1 - .2 * lines)[..., None]
        col = mix(col, col * np.array([1.02, 1.0, .96]), ss(.2, .9, np.cos(th)))
        zm = self.mouth_z(y)
        col = mix(col, MUZZLE * (1 + .04 * strands)[..., None], .75 * ss(-.170, -.196, y))
        for side in (1, -1):
            g = aniso(P, self.nostril[side], (side * .55, 0, .83), .0105, .0029)
            col = mix(col, NOSTRIL, ss(.2, .55, g))
            col = mix(col, rgb("C9A39E"), .5 * ss(.05, .2, g) * ss(.35, .2, g))
            de = np.linalg.norm(P - self.eye[side], axis=-1)
            col = mix(col, rgb("E6CFCB"), .45 * ss(.011, .014, de) * ss(.022, .016, de))
            col = mix(col, rgb("4A3A36"), .8 * ss(.014, .011, de))
            dh = np.linalg.norm(P - self.horn[side], axis=-1)
            col *= (1 - .16 * ss(.012, .018, dh) * ss(.03, .022, dh))[..., None]
            tear = aniso(P, self.eye[side] + np.array([side * -.004, -.016, -.012]),
                         (0, -.6, -.8), .012, .0025)
            col = mix(col, rgb("B9AAA4"), .35 * tear)
        dm = np.abs(z - zm)
        front = ss(-.113, -.130, y)
        col = mix(col, LIP, .85 * np.exp(-(dm / .0045) ** 2) * front)
        col = mix(col, MOUTH, np.exp(-(dm / .0014) ** 2) * front)
        philtrum = np.exp(-(x / .0016) ** 2) * ss(zm, zm + .004, z) * ss(zm + .026, zm + .02, z)
        col = mix(col, LIP, .6 * philtrum * ss(-.19, -.20, y))
        col = mix(col, col * np.array([.97, .95, .86]), .5 * gauss(P, self.local(self.s_of_y(-.145), pi), .02))
        return col


def horn_ridge(t):
    t = np.asarray(t, float)
    phase = (t - .04) * 11 / .84
    return (.5 + .5 * np.cos(tau * phase)) ** 2 * ss(0, .04, t) * ss(.92, .8, t)


def paint_eye(T, S):
    dx, dy = (T - .5) * 2, (S - .5) * 2
    r = np.hypot(dx, dy)
    shape = T.shape
    streak = noise(shape, 1.2, 1.2, 21)
    ang = np.arctan2(dy, dx)
    fib = .5 + .5 * np.sin(ang * 38 + 2 * streak)
    iris = mix(IRIS_IN, IRIS_OUT, ss(.15, .78, r)) * (1 + .08 * (fib - .5))[..., None]
    col = mix(rgb("6E5650"), iris, ss(.84, .78, r))
    col = mix(col, rgb("5B3A12"), .55 * ss(.62, .80, r) * ss(.86, .78, r))
    pupil = (np.abs(dx) / .40) ** 4 + (np.abs(dy) / .13) ** 4
    col = mix(col, rgb("0B0909"), ss(1.25, .9, pupil))
    col = mix(col, rgb("FFF9EE"), .9 * np.exp(-((dx + .30) ** 2 + (dy - .34) ** 2) / .006))
    return col


def paint_lid(T, S):
    chi = tau * T
    margin = ss(.2, .9, -np.sin(chi))
    col = mix(rgb("E9DDD8"), FUR, ss(0, .8, np.sin(chi)))
    return mix(col, rgb("3A2A28"), margin)


def paint_horn(T, S):
    shape = T.shape
    striae = noise(shape, 14, .6, 31)
    col = mix(HORN_BASE, HORN_MID, ss(0, .35, S))
    col = mix(col, HORN_TIP, ss(.55, 1, S))
    ridge = horn_ridge(S)
    col *= (.80 + .22 * ridge + .035 * striae)[..., None]
    col *= (1 - .25 * ss(.05, 0, S))[..., None]
    return col


def paint_ear(T, S):
    shape = T.shape
    strands = noise(shape, 6, .6, 41)
    inner = ss(.52, .58, T) * ss(.98, .92, T)
    fur = FUR * (1 + .05 * strands)[..., None]
    veins = np.clip(noise(shape, 10, .8, 42) - 1.2, 0, 1)
    pink = PINK * (1 - .12 * veins)[..., None] * (1 - .12 * ss(.6, .1, S))[..., None]
    hair = .25 + .3 * np.clip(noise(shape, 4, .5, 43), 0, 1)
    col = mix(fur, mix(pink, fur, hair * ss(.3, .9, S) * .5), inner * ss(.03, .12, S))
    return col


def paint_beard(T, S):
    shape = T.shape
    strands = .7 * noise(shape, 10, .5, 51) + .3 * noise(shape, 3, .5, 52)
    col = FUR * (1 + .07 * strands)[..., None]
    col = mix(col, rgb("D9D0BC"), .5 * ss(.4, 1, S))
    return col


# --------------------------------------------------------------------- body

def joints():
    J = {
        "root": ((0, 0, 0), (0, 0, .16), None),
        "hips": ((0, 0, .97), (0, 0, 1.10), "root"),
        "spine": ((0, 0, 1.10), (0, -.004, 1.27), "hips"),
        "chest": ((0, -.004, 1.27), (0, .008, 1.47), "spine"),
        "neck": ((0, .012, 1.47), tuple(HEAD_PIVOT), "chest"),
        "head": (tuple(HEAD_PIVOT), (0, -.05, 1.75), "neck"),
    }
    for sign, side in ((1, "L"), (-1, "R")):
        def P(x, y, z):
            return (sign * x, y, z)
        J[f"shoulder.{side}"] = (P(.02, .005, 1.43), P(.16, .007, 1.40), "chest")
        J[f"upper_arm.{side}"] = (P(.168, .008, 1.388), P(.212, .032, 1.100), f"shoulder.{side}")
        J[f"forearm.{side}"] = (P(.212, .032, 1.100), P(.236, -.010, .850), f"upper_arm.{side}")
        J[f"hand.{side}"] = (P(.236, -.010, .850), P(.241, -.020, .760), f"forearm.{side}")
        J[f"thigh.{side}"] = (P(.095, 0, .93), P(.100, -.012, .50), "hips")
        J[f"shin.{side}"] = (P(.100, -.012, .50), P(.105, .025, .09), f"thigh.{side}")
        J[f"foot.{side}"] = (P(.105, .025, .09), P(.113, -.12, .03), f"shin.{side}")
    return J


def neck(B):
    zs = np.array([1.40, 1.41, 1.44, 1.47, 1.50, 1.53, 1.56, 1.59, 1.615, 1.63])
    radius = curve([(1.40, .070), (1.47, .066), (1.52, .063), (1.56, .064), (1.60, .068), (1.63, .066)])
    psi = tau * np.arange(14) / 14
    rows = []
    for z in zs:
        r = radius(z)
        cy = .022 - .148 * (z - 1.40)
        x = r * np.sin(psi) * (1 - .06 * np.clip(-np.cos(psi), 0, None))
        y = cy + .92 * r * np.cos(psi)
        rows.append(np.stack([x, y, np.full_like(x, z)], -1))

    def weight(p):
        z = p[2]
        if z < 1.53:
            return blend("chest", "neck", ss(1.45, 1.50, z))
        return blend("neck", "head", ss(1.555, 1.595, z))
    B.loft("neck", np.array(rows), "neck", weight, s=(zs - zs[0]) / (zs[-1] - zs[0]))

    @B.painter("neck")
    def paint(T, S):
        z = 1.40 + S * .235
        psi = tau * T
        shape = T.shape
        strands = noise(shape, 5, .35, 61)
        front = ss(0, -1, np.cos(psi))
        edge = 1.490 - .004 * front + .004 * strands
        fur = ss(edge - .005, edge + .006, z)
        skin = SKIN * (1 + .03 * noise(shape, 2, 2, 62))[..., None]
        skin = mix(skin, SKIN_SHADE, .5 * ss(1.52, 1.49, z))
        hair = FUR * (1 + .06 * noise(shape, 7, .5, 63))[..., None]
        hair = mix(hair, hair * np.array([.86, .87, .9]), ss(1.56, 1.50, z))
        return mix(skin, hair, fur)


TORSO = [  # z, half width, front depth, back depth, centre y, label
    (.870, .000, .000, .000, .012, "tr"),
    (.876, .050, .030, .045, .012, "tr"),
    (.890, .100, .060, .080, .012, "tr"),
    (.910, .145, .082, .103, .012, "tr"),
    (.935, .168, .094, .114, .012, "tr"),
    (.950, .171, .097, .126, .010, "hem"),
    (.954, .178, .103, .132, .010, "sh"),
    (.965, .177, .103, .129, .009, "sh"),
    (1.00, .170, .101, .117, .006, "sh"),
    (1.04, .160, .099, .102, .003, "sh"),
    (1.08, .153, .099, .095, .000, "sh"),
    (1.12, .152, .103, .094, -.002, "sh"),
    (1.17, .157, .111, .097, -.004, "sh"),
    (1.22, .164, .119, .102, -.006, "sh"),
    (1.27, .170, .125, .108, -.007, "sh"),
    (1.32, .175, .127, .112, -.007, "sh"),
    (1.36, .179, .123, .112, -.006, "sh"),
    (1.39, .181, .115, .108, -.004, "sh"),
    (1.415, .178, .105, .102, -.001, "sh"),
    (1.435, .165, .094, .094, .002, "sh"),
    (1.452, .140, .082, .086, .004, "sh"),
    (1.466, .110, .072, .078, .006, "sh"),
    (1.477, .086, .068, .073, .008, "col"),
    (1.486, .077, .065, .069, .009, "col"),
    (1.492, .073, .062, .066, .010, "col"),
    (1.489, .068, .060, .064, .010, "col"),
    (1.470, .000, .000, .000, .010, "col"),
]


def torso_fold(psi, z):
    amp = .005 * ss(.955, .99, z) * ss(1.17, 1.06, z) + .0025 * ss(1.10, 1.18, z) * ss(1.40, 1.30, z)
    wave = np.sin(7 * psi + 6 * z + .8 * np.sin(3 * psi + 2 * z)) + .4 * np.sin(13 * psi - 9 * z)
    return amp * wave / 1.4, amp


def torso(B):
    rows = np.array([r[:5] for r in TORSO])
    labels = [r[5] for r in TORSO]
    n = 30
    psi = tau * np.arange(n) / n
    P = []
    for z, w, df, db, cy in rows:
        e = 2.5 if z < 1.42 else 2.2
        sn, cs = np.sin(psi), np.cos(psi)
        x = w * np.sign(sn) * np.abs(sn) ** (2 / e)
        y = cy + np.where(cs > 0, db, df) * np.sign(cs) * np.abs(cs) ** (2 / e)
        fold, _ = torso_fold(psi, z)
        k = 1 + fold / max(w, .05)
        P.append(np.stack([x * k, cy + (y - cy) * k, np.full(n, z)], -1))
    steps = np.abs(np.diff(rows[:, 0])) + np.abs(np.diff(rows[:, 1]))
    s = np.concatenate([[0], np.cumsum(steps)]) / steps.sum()

    def weight(p):
        x, y, z = p
        w = blend("hips", "spine", ss(1.05, 1.15, z)) if z < 1.12 else blend("spine", "chest", ss(1.22, 1.32, z))
        sh = float(ss(.10, .17, abs(x)) * ss(1.34, 1.42, z)) * .65
        if sh > 1e-3:
            w = {k: v * (1 - sh) for k, v in w.items()}
            w["shoulder." + ("L" if x > 0 else "R")] = sh
        return w
    B.loft("torso", np.array(P), "torso", weight, s=s)

    idx = np.arange(len(rows))

    @B.painter("torso")
    def paint(T, S):
        f = np.interp(S, s, idx)
        z = np.interp(f, idx, rows[:, 0])
        lab = np.array(labels)[np.clip(np.floor(f).astype(int), 0, len(labels) - 1)]
        psi = tau * T
        shape = T.shape
        weave = noise(shape, .6, .6, 71)
        fold, amp = torso_fold(psi, z)
        shade = np.where(amp > 0, fold / np.maximum(amp, 1e-6), 0)
        shirt = SHIRT * (1 + .05 * weave + .16 * shade)[..., None]
        shirt *= (1 + .10 * ss(1.15, 1.42, z))[..., None]
        seam = np.exp(-((np.abs(np.sin(psi)) - 1) / .004) ** 2)
        shirt *= (1 - .25 * seam * ss(1.42, 1.38, z))[..., None]
        shirt *= (1 - .30 * np.exp(-((z - .968) / .0018) ** 2))[..., None]
        rib = .5 + .5 * np.sin(psi * 140)
        collar = SHIRT * (1.12 + .10 * rib + .04 * weave)[..., None]
        trousers = NAVY * (1 + .05 * weave)[..., None]
        col = np.where((lab == "col")[..., None], collar, shirt)
        col = np.where((lab == "hem")[..., None], SHIRT * .6, col)
        return np.where((lab == "tr")[..., None], trousers, col)


def limb_joints(side):
    J = joints()
    return {k: np.array(J[f"{k}.{side}"][0]) for k in ("upper_arm", "forearm", "hand", "thigh", "shin", "foot")}, J


def sleeves(B):
    for sign, side in ((1, "L"), (-1, "R")):
        j, J = limb_joints(side)
        S, E = j["upper_arm"], j["forearm"]
        inner = np.array([sign * .095, .007, 1.402])
        path, knots, length = polyline([inner, S, S + .2 * (E - S), S + .45 * (E - S)])
        table = [(0, .0), (.012, .038), (.035, .048), (.058, .054), (.078, .056), (.102, .056),
                 (.130, .055), (.160, .054), (.190, .054), (.195, .050), (.191, .045), (.165, .0)]
        centres = path(np.array([d for d, _ in table]) / length)
        T, N, Bn = transport(centres, np.array([sign, 0, 0.0]))
        chi = tau * np.arange(16) / 16
        rows = []
        for i, (d, r) in enumerate(table):
            k = 1 + .035 * np.sin(4 * chi + 20 * d) * ss(.09, .15, d)
            rows.append(centres[i] + (N[i] * (.94 * r * np.cos(chi) * k)[:, None]
                                      + Bn[i] * (r * np.sin(chi) * k)[:, None]))
        steps = np.abs(np.diff([d for d, _ in table])) + np.abs(np.diff([r for _, r in table]))
        s = np.concatenate([[0], np.cumsum(steps)]) / steps.sum()
        weights = [blend(f"shoulder.{side}", f"upper_arm.{side}", ss(.03, .085, d)) for d, _ in table]
        B.loft("sleeves", np.array(rows), "sleeve", weights, s=s)
    hem = s[8]

    @B.painter("sleeve")
    def paint(T, S):
        shape = T.shape
        weave = noise(shape, .6, .6, 81)
        chi = tau * T
        col = SHIRT * (1 + .05 * weave + .12 * np.sin(4 * chi + 20 * .2 * S) * ss(.5, .8, S))[..., None]
        col *= (1 - .3 * np.exp(-((S - hem + .03) / .006) ** 2))[..., None]
        return mix(col, SHIRT * .35, ss(hem, hem + .03, S))


def arms(B):
    table = [(0.0, .0, .0), (.03, .043, .045), (.12, .044, .046), (.22, .043, .047), (.32, .041, .045),
             (.40, .038, .041), (.47, .035, .038), (.53, .034, .037), (.58, .037, .039), (.64, .040, .039),
             (.71, .038, .036), (.78, .034, .032), (.85, .029, .029), (.91, .024, .027), (.96, .021, .026),
             (1.0, .020, .025), (1.03, .0, .0)]
    for sign, side in ((1, "L"), (-1, "R")):
        j, _ = limb_joints(side)
        S, E, W = j["upper_arm"], j["forearm"], j["hand"]
        H = np.array(joints()[f"hand.{side}"][1])
        path, knots, length = polyline([S + np.array([0, 0, .02]), S, E, W, W + .03 * unit(H - W)])
        elbow, wrist = knots[2], knots[3]

        def place(f):
            return np.interp(f, [0, .53, 1.0, 1.03], [knots[1], elbow, wrist, wrist + .03 / length])
        centres = path(np.array([place(f) for f, _, _ in table]))
        centres[0] = path(knots[1] * .3)
        T, N, Bn = transport(centres, np.array([sign, 0, 0.0]))
        chi = tau * np.arange(12) / 12
        rows = []
        for i, (f, a, b) in enumerate(table):
            olecranon = .004 * np.exp(-((f - .53) / .05) ** 2) * np.clip(-np.sin(chi), 0, None) ** 3
            rows.append(centres[i] + N[i] * (a * np.cos(chi))[:, None]
                        + Bn[i] * ((b + olecranon) * np.sin(chi))[:, None])

        def weight(i):
            f = table[i][0]
            if f < .75:
                return blend(f"upper_arm.{side}", f"forearm.{side}", ss(.45, .61, f))
            return blend(f"forearm.{side}", f"hand.{side}", ss(.95, 1.02, f))
        B.loft("arms", np.array(rows), "arm", [weight(i) for i in range(len(table))],
               s=np.array([f for f, _, _ in table]) / 1.03)

    @B.painter("arm")
    def paint(T, S):
        shape = T.shape
        mottle = noise(shape, 3, 3, 91)
        col = SKIN * (1 + .035 * mottle)[..., None]
        chi = tau * T
        col = mix(col, SKIN_SHADE, .35 * np.exp(-((S - .53 / 1.03) / .04) ** 2) * np.clip(-np.sin(chi), 0, 1))
        return mix(col, SKIN * 1.04, .4 * np.clip(np.sin(chi), 0, 1) * ss(.6, .9, S))


FINGERS = [  # across offset, phalanx lengths, base radius, curl per joint, spread
    (.023, (.037, .023, .019), .0088, (.35, .45, .30), .02),
    (.0075, (.042, .026, .020), .0092, (.40, .50, .30), .0),
    (-.008, (.039, .024, .019), .0087, (.45, .55, .35), -.02),
    (-.022, (.031, .019, .017), .0077, (.52, .60, .40), -.05),
]


def hands(B):
    wf = curve([(-.012, .019), (0, .022), (.03, .031), (.06, .037), (.085, .038), (.099, .033)])
    tn = curve([(-.012, .015), (0, .016), (.04, .016), (.08, .013), (.099, .010)])
    ds = np.array([-.012, -.004, .012, .03, .05, .068, .082, .092, .099, .104])
    for sign, side in ((1, "L"), (-1, "R")):
        W, H = (np.array(p) for p in joints()[f"hand.{side}"][:2])
        D = unit(H - W)
        F = unit(np.array([0, -1.0, 0]) + D * D[1])
        N = unit(np.cross(D, F))
        if np.dot(N, (-sign, 0, 0)) < 0:
            N = -N
        chi = tau * np.arange(10) / 10
        cs, sn = np.cos(chi), np.sin(chi)
        rows = []
        for d in ds:
            dd = min(d, .099)
            f = wf(dd) * np.sign(cs) * np.abs(cs) ** (2 / 3)
            n = tn(dd) * np.sign(sn) * np.abs(sn) ** (2 / 3)
            cup = -.004 * (1 - (f / wf(dd)) ** 2) * (n > 0)
            thenar = .007 * np.exp(-((dd - .02) / .02) ** 2 - ((f - .6 * wf(dd)) / .012) ** 2) * (n > 0)
            scale = 1 if d < .099 else .25
            rows.append(W + D * d + scale * (F * f[:, None] + N * (n + cup + thenar)[:, None]))
        weights = [blend(f"forearm.{side}", f"hand.{side}", ss(-.012, .01, d)) for d in ds]
        B.loft("hands", np.array(rows), "palm", weights, s=(ds - ds[0]) / (ds[-1] - ds[0]))
        hand = {f"hand.{side}": 1}
        for across, lengths, r0, curls, spread in FINGERS:
            knuckle = W + D * .094 + F * across
            finger(B, knuckle, unit(D + F * spread), N, lengths, r0, curls, hand)
        thumb_dir = unit(D * .85 + F * .38 + N * .32)
        finger(B, W + D * .022 + F * .026 + N * .007, thumb_dir, unit(N * .6 - F * .8),
               (.030, .026, .021), .0108, (.12, .22, .18), hand, inset=.008)

    @B.painter("palm")
    def paint_palm(T, S):
        shape = T.shape
        col = SKIN * (1 + .03 * noise(shape, 2, 2, 101))[..., None]
        palm_side = np.clip(np.sin(tau * T), 0, 1)
        return mix(col, rgb("D6A68C"), .5 * palm_side)

    @B.painter("finger")
    def paint_finger(T, S):
        shape = T.shape
        col = SKIN * (1 + .03 * noise(shape, 2, 2, 102))[..., None]
        chi = tau * T
        col = mix(col, rgb("D6A68C"), .45 * np.clip(np.cos(chi), 0, 1))
        nail = ss(.36, .40, T) * ss(.64, .60, T) * ss(.76, .80, S) * ss(.98, .95, S)
        col = mix(col, rgb("E2BBA8"), .85 * nail)
        crease = np.exp(-((S - .55) / .012) ** 2) + np.exp(-((S - .80) / .012) ** 2)
        return col * (1 - .10 * crease * np.clip(-np.cos(chi), 0, 1))[..., None]


def finger(B, knuckle, direction, palm_normal, lengths, r0, curls, weights, inset=.014):
    d = unit(direction)
    n = unit(palm_normal - d * np.dot(palm_normal, d))
    pts, frames, radii = [knuckle - d * inset, knuckle], [(d, n), (d, n)], [r0 * .9, r0]
    p = knuckle
    for k, (length, c) in enumerate(zip(lengths, curls)):
        d, n = unit(d * cos(c) + n * sin(c)), unit(n * cos(c) - d * sin(c))
        if k < 2:
            pts += [p + d * length * .5, p + d * length]
            radii += [r0 * (.96 - .07 * k), r0 * (.90 - .08 * k)]
            frames += [(d, n)] * 2
        else:
            pts += [p + d * length * .55, p + d * length * .88, p + d * length]
            radii += [r0 * .78, r0 * .62, 0]
            frames += [(d, n)] * 3
        p = p + d * length
    chi = tau * np.arange(6) / 6
    rows = []
    for c, (d, n), r in zip(pts, frames, radii):
        side = np.cross(d, n)
        rows.append(c + n * (.88 * r * np.cos(chi))[:, None] + side * (r * np.sin(chi))[:, None])
    lengths_cum = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(np.array(pts), axis=0), axis=1))])
    B.loft("hands", np.array(rows), "finger", weights, s=lengths_cum / lengths_cum[-1])


LEG = [  # z, lateral, front-back, label
    (1.02, .055, .058, "tr"), (1.00, .068, .072, "tr"), (.95, .078, .082, "tr"), (.90, .087, .100, "tr"),
    (.84, .089, .100, "tr"), (.76, .088, .093, "tr"), (.68, .082, .087, "tr"), (.60, .077, .082, "tr"),
    (.53, .073, .078, "tr"), (.46, .072, .076, "tr"), (.39, .072, .076, "tr"), (.32, .070, .073, "tr"),
    (.25, .067, .069, "tr"), (.19, .063, .065, "tr"), (.15, .058, .060, "tr"), (.128, .056, .058, "tr"),
    (.118, .047, .050, "band"), (.106, .048, .051, "band"), (.094, .048, .051, "band"),
    (.082, .047, .050, "band"), (.076, .040, .042, "band"), (.085, .0, .0, "band"),
]


def leg_fold(psi, z):
    amp = .0022 * ss(.95, .80, z) + .0016 * ss(.70, .45, z) * ss(.13, .2, z)
    wave = np.sin(5 * psi + 9 * z + 1.3 * np.sin(2 * psi + 4 * z))
    gather = .0028 * ss(.12, .14, z) * ss(.22, .17, z) * np.sin(110 * z + 2 * psi)
    return amp * wave + gather, amp + .0028 * ss(.12, .14, z) * ss(.22, .17, z)


def legs(B):
    rows_t = np.array([r[:3] for r in LEG])
    labels = [r[3] for r in LEG]
    psi = tau * np.arange(16) / 16
    steps = np.abs(np.diff(rows_t[:, 0])) + np.abs(np.diff(rows_t[:, 1]))
    s = np.concatenate([[0], np.cumsum(steps)]) / steps.sum()
    for sign, side in ((1, "L"), (-1, "R")):
        J = joints()
        hip, knee, ankle = (np.array(J[f"{b}.{side}"][0]) for b in ("thigh", "shin", "foot"))
        zk = [1.03, hip[2], .84, knee[2], ankle[2], .07]
        xk = [sign * .082, sign * .088, sign * .095, knee[0], ankle[0], ankle[0]]
        yk = [0, hip[1], -.004, knee[1], ankle[1], ankle[1]]
        rows = []
        for z, a, b in rows_t:
            c = np.array([np.interp(z, zk[::-1], xk[::-1]), np.interp(z, zk[::-1], yk[::-1]), z])
            c[1] += .014 * ss(.70, .93, z) * ss(1.03, .97, z)
            fold, _ = leg_fold(psi, z)
            k = 1 + fold / max(a, .04)
            x = -sign * a * np.cos(psi) * k
            y = -b * np.sin(psi) * k
            rows.append(c + np.stack([x, y, np.zeros_like(x)], -1))

        def weight(i):
            z = rows_t[i, 0]
            if z > .80:
                return blend(f"thigh.{side}", "hips", ss(.93, 1.02, z))
            if z > .2:
                return blend(f"shin.{side}", f"thigh.{side}", ss(.45, .57, z))
            return blend(f"foot.{side}", f"shin.{side}", ss(.07, .14, z) * .4 + .6)
        B.loft("legs", np.array(rows), "leg", [weight(i) for i in range(len(LEG))], s=s)

    idx = np.arange(len(LEG))

    @B.painter("leg")
    def paint(T, S):
        f = np.interp(S, s, idx)
        z = np.interp(f, idx, rows_t[:, 0])
        lab = np.array(labels)[np.clip(np.floor(f).astype(int), 0, len(labels) - 1)]
        psi = tau * T
        shape = T.shape
        weave = noise(shape, .6, .6, 111)
        fold, amp = leg_fold(psi, z)
        shade = np.where(amp > 0, fold / np.maximum(amp, 1e-6), 0)
        col = NAVY * (1 + .05 * weave + .14 * shade)[..., None]
        col *= (1 - .25 * np.exp(-(np.abs(np.cos(psi) - 1) / .0015)))[..., None]
        col *= (1 + .06 * np.exp(-((z - .51) / .05) ** 2) * np.clip(np.sin(psi), 0, 1))[..., None]
        rib = .5 + .5 * np.sin(z * 900)
        band = OCHRE * (1 + .06 * rib + .04 * weave)[..., None]
        band *= (1 - .3 * (np.exp(-((z - .117) / .002) ** 2) + np.exp(-((z - .083) / .002) ** 2)))[..., None]
        return np.where((lab == "band")[..., None], band, col)


SHOE_TABLE = [  # forward offset from the ankle, half width, top height
    (.062, .000, .046), (.058, .018, .045), (.050, .030, .075), (.035, .037, .090), (.015, .041, .098),
    (-.010, .044, .095), (-.040, .047, .085), (-.075, .050, .070), (-.110, .051, .058),
    (-.140, .049, .050), (-.165, .043, .044), (-.182, .032, .036), (-.192, .015, .026), (-.195, .0, .022),
]


def shoe_section(w, top, phi):
    sn, cs = np.sin(phi), np.cos(phi)
    zc = .4 * top
    x = w * np.sign(sn) * np.abs(sn) ** (2 / 3)
    z = np.where(cs > 0, zc - zc * np.abs(cs) ** (2 / 6), zc + (top - zc) * np.abs(cs) ** (2 / 2.3))
    return x, z


def shoes(B):
    table = np.array(SHOE_TABLE)
    phi = tau * np.arange(14) / 14
    for sign, side in ((1, "L"), (-1, "R")):
        ankle = np.array(joints()[f"foot.{side}"][0])
        yaw = sign * .09
        fwd = np.array([sin(yaw), -cos(yaw), 0])
        lat = np.array([cos(yaw), sin(yaw), 0])
        rows = []
        for off, w, top in table:
            x, z = shoe_section(w, top, phi)
            c = np.array([ankle[0], ankle[1], 0]) - fwd * off
            rows.append(c + lat * x[:, None] + np.array([0, 0, 1.0]) * z[:, None])
        weights = [blend(f"foot.{side}", f"shin.{side}", .25 * ss(-.01, .04, off)) for off, _, _ in table]
        B.loft("shoes", np.array(rows), "shoe", weights)

    idx = np.arange(len(table))

    @B.painter("shoe")
    def paint(T, S):
        f = S * (len(table) - 1)
        off, w, top = (np.interp(f, idx, table[:, k]) for k in range(3))
        x, z = shoe_section(w, top, tau * T)
        shape = T.shape
        col = SHOE * (1 + .06 * noise(shape, 2, 2, 121))[..., None]
        col = mix(col, SOLE, ss(.016, .012, z))
        col *= (1 - .35 * np.exp(-((z - .0175) / .0012) ** 2))[..., None]
        laces = (np.abs(x) < .016) * ss(-.012, -.02, off) * ss(-.09, -.08, off) * (z > top - .008)
        bars = .5 + .5 * np.sin(off * 420)
        col = mix(col, rgb("3B3836"), .7 * laces * bars)
        return mix(col, col * 1.35, .5 * np.exp(-((off + .16) / .006) ** 2) * (z > .02))


# ------------------------------------------------------------- assembling

def build():
    B = Builder()
    head = Head()
    head.build(B)
    neck(B)
    torso(B)
    sleeves(B)
    arms(B)
    hands(B)
    legs(B)
    shoes(B)
    return B


def paint_atlas(B, path):
    img = np.zeros((ATLAS, ATLAS, 3))
    img[:] = SHIRT
    for island, fn in B.painters.items():
        x0, y0, x1, y1 = ISLANDS[island]
        xs = (np.arange(x0, x1) + .5 - x0 - PAD) / (x1 - x0 - 2 * PAD)
        ys = (np.arange(y0, y1) + .5 - y0 - PAD) / (y1 - y0 - 2 * PAD)
        T, S = np.meshgrid(np.clip(xs, 0, 1), np.clip(ys, 0, 1))
        img[y0:y1, x0:x1] = np.clip(fn(T, S), 0, 1)
    data = np.ascontiguousarray((img[::-1] * 255 + .5).clip(0, 255).astype(np.uint8))
    buf = oiio.ImageBuf(data)
    buf.specmod().attribute("CompressionQuality", 86)
    buf.write(str(path))
    image = bpy.data.images.load(str(path))
    image.name = "GoatMan_Atlas"
    image.pack()
    return image


def vertex_ao(mesh, strengths, rays=28, distance=.16):
    verts = [v.co.copy() for v in mesh.vertices]
    tree = BVHTree.FromPolygons(verts, [tuple(p.vertices) for p in mesh.polygons])
    golden = pi * (3 - sqrt(5))
    dirs = []
    for k in range(rays):
        z = sqrt(1 - (k + .5) / rays)
        r = sqrt(max(0, 1 - z * z))
        dirs.append((r * cos(golden * k), r * sin(golden * k), z))
    ao = np.ones(len(verts))
    for i, v in enumerate(mesh.vertices):
        n = v.normal.copy()
        a = Vector((1, 0, 0)) if abs(n.x) < .9 else Vector((0, 1, 0))
        t1 = n.cross(a).normalized()
        t2 = n.cross(t1)
        origin = v.co + n * .0015
        occ = 0.0
        for dx, dy, dz in dirs:
            hit = tree.ray_cast(origin, t1 * dx + t2 * dy + n * dz, distance)
            if hit[0] is not None:
                occ += 1 - hit[3] / distance
        ao[i] = 1 - strengths[i] * .95 * occ / rays
    edges = np.empty(len(mesh.edges) * 2, int)
    mesh.edges.foreach_get("vertices", edges)
    edges = edges.reshape(-1, 2)
    for _ in range(2):
        acc = ao.copy()
        cnt = np.ones(len(ao))
        np.add.at(acc, edges[:, 0], ao[edges[:, 1]])
        np.add.at(acc, edges[:, 1], ao[edges[:, 0]])
        np.add.at(cnt, edges[:, 0], 1)
        np.add.at(cnt, edges[:, 1], 1)
        ao = acc / cnt
    return np.clip(ao, .3, 1)


def create_object(B, rig, collection, image):
    mesh = bpy.data.meshes.new("GoatMan_Body")
    mesh.from_pydata(B.co, [], [tuple(int(i) for i in f) for f in B.faces])
    uv = mesh.uv_layers.new(name="Atlas")
    flat = [c for corners in B.uvs for uvc in corners for c in uvc]
    uv.data.foreach_set("uv", flat)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    mesh.shade_smooth()
    mesh.update()
    ao = vertex_ao(mesh, np.array(B.ao))
    color = mesh.color_attributes.new(name="AO", type="BYTE_COLOR", domain="POINT")
    tint = np.stack([ao, ao ** 1.08, ao ** 1.22, np.ones_like(ao)], -1)
    color.data.foreach_set("color", tint.ravel())
    mesh.color_attributes.active_color = color
    material = bpy.data.materials.new("GoatMan_Material")
    material.use_nodes = True
    nodes, links = material.node_tree.nodes, material.node_tree.links
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .82
    shader.inputs["Specular IOR Level"].default_value = .35
    texture = nodes.new("ShaderNodeTexImage")
    texture.image = image
    pigment = nodes.new("ShaderNodeVertexColor")
    pigment.layer_name = color.name
    multiply = nodes.new("ShaderNodeMixRGB")
    multiply.blend_type = "MULTIPLY"
    multiply.inputs[0].default_value = 1
    links.new(texture.outputs["Color"], multiply.inputs[1])
    links.new(pigment.outputs["Color"], multiply.inputs[2])
    links.new(multiply.outputs[0], shader.inputs["Base Color"])
    mesh.materials.append(material)
    obj = bpy.data.objects.new("GoatMan_Body", mesh)
    collection.objects.link(obj)
    groups = {}
    for index, weights in enumerate(B.weights):
        for bone, value in weights.items():
            if bone not in groups:
                groups[bone] = obj.vertex_groups.new(name=bone)
            groups[bone].add([index], value, "REPLACE")
    modifier = obj.modifiers.new("Armature", "ARMATURE")
    modifier.object = rig
    obj.parent = rig
    return obj
