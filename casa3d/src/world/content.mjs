import { WORLD_ZONE_IDS as Z } from './catalog.mjs';
import { MEADOW_ENABLED } from '../rooms/layout.mjs';

// Scene instances, separate from reusable assets and their quality tiers.
// Structural content remains resident. Decorative visibility never removes physics.
export const WORLD_CONTENT = Object.freeze([
  { id: 'contact-booth', root: 'ContactBooth', zone: Z.GARDEN, kind: 'structure', asset: 'contact-booth' },
  { id: 'asteroid-ground', root: 'asteroid', zone: Z.ASTEROID, kind: 'structure' },
  { id: 'asteroid-atmosphere', root: 'AsteroidAtmosphere', zone: Z.ASTEROID, kind: 'structure' },
  { id: 'asteroid-cat-colony', root: 'AsteroidCatColony', zone: Z.ASTEROID, kind: 'structure', asset: 'toon-cat' },
  { id: 'asteroid-penguin-colony', root: 'AsteroidPenguinColony', zone: Z.ASTEROID, kind: 'structure', asset: 'penguin' },
  { id: 'mansion-shell', root: 'ExteriorHome', zone: Z.HOUSE_SHELL, kind: 'structure' },
  { id: 'arrival-curtain', root: 'ArrivalCurtain', zone: Z.ARRIVAL, kind: 'structure' },
  { id: 'entry-intercom', root: 'EntryVideoIntercom', zone: Z.HOUSE_SHELL, kind: 'structure' },
  { id: 'basement', root: 'Interior_0', zone: Z.BASEMENT, kind: 'structure' },
  { id: 'living-room', root: 'Interior_1', zone: Z.LIVING, kind: 'structure' },
  { id: 'kitchen', root: 'Interior_2', zone: Z.KITCHEN, kind: 'structure' },
  { id: 'upper-gallery', root: 'Interior_3', zone: Z.GALLERY, kind: 'structure' },
  { id: 'observatory', root: 'Interior_4', zone: Z.OBSERVATORY, kind: 'structure' },
  { id: 'elevator', root: 'elevator', zone: Z.HOUSE_SHELL, kind: 'structure' },
  { id: 'landing-beehive', root: 'LandingBeehive', zone: Z.ASTEROID, kind: 'decoration', asset: 'beehive' },
  { id: 'lollipop-basket', root: 'LollipopBasket', zone: Z.ASTEROID, kind: 'structure', asset: 'lollipop-basket' },
  { id: 'landing-mug', root: 'LandingMug', zone: Z.ASTEROID, kind: 'structure' },
  { id: 'landing-jetpack', root: 'LandingJetpack', zone: Z.ARRIVAL, kind: 'structure' },
  { id: 'music-monolith', root: 'MusicMonolith', zone: Z.ARRIVAL, kind: 'structure', asset: 'music-monolith' },
  { id: 'arrival-goat-man', root: 'ArrivalGoatMan', zone: Z.ARRIVAL, kind: 'structure', asset: 'goat-man' },
  { id: 'arrival-bear-man', root: 'ArrivalBearMan', zone: Z.ARRIVAL, kind: 'structure', asset: 'bear-man' },
  { id: 'chocolate-fountain', root: 'ChocolateTritonFountain', zone: Z.ASTEROID, kind: 'decoration', asset: 'fountain' },
  { id: 'crashed-ufo', root: 'CrashedUFO', zone: Z.ASTEROID, kind: 'decoration' },
  { id: 'landing-keyboard', root: 'AsteroidKeyboard', zone: Z.ARRIVAL, kind: 'decoration' },
  { id: 'punchball', root: 'AsteroidPunchball', zone: Z.SPORTS, kind: 'decoration' },
  { id: 'garden-rocks', root: 'NaturalRocks', zone: Z.GARDEN, kind: 'decoration' },
  { id: 'garden-trees', root: 'NaturalTrees', zone: Z.GARDEN, kind: 'decoration' },
  ...(MEADOW_ENABLED ? [{ id: 'meadow', root: 'FluffyMeadow', zone: Z.ASTEROID, kind: 'decoration' }] : []),
  { id: 'stone-paths', root: 'RoundStoneLandscape', zone: Z.GARDEN, kind: 'structure' },
  { id: 'soccer-pitch', root: 'BlenderSoccerPitch', zone: Z.SPORTS, kind: 'structure' },
  { id: 'garden-pond', root: 'DeepGardenPond', zone: Z.GARDEN, kind: 'structure' },
  { id: 'garden-pond-exit', root: 'DeepGardenPondExit', zone: Z.GARDEN, kind: 'structure' },
  { id: 'pond-shark', root: 'PondShark', zone: Z.GARDEN, kind: 'structure', asset: 'squalo' },
  { id: 'pond-fish-school', root: 'PondFishSchool', zone: Z.GARDEN, kind: 'structure', asset: 'banco-acquario' },
  { id: 'asteroid-coaster', root: 'AsteroidCoaster', zone: Z.ARRIVAL, kind: 'structure' },
  { id: 'arrival-scimmia', root: 'ArrivalScimmia', zone: Z.ARRIVAL, kind: 'structure', asset: 'scimmia-npc' },
  { id: 'garden-stage', root: 'GardenStage', zone: Z.GARDEN, kind: 'structure', asset: 'garden-stage' },
  { id: 'lynx-temple', root: 'LynxTemple', zone: Z.GARDEN, kind: 'structure', asset: 'lynx-temple' },
].map(Object.freeze));

/** Register after content is assembled, before the final parent batching pass. */
export function registerWorldContent(zones, world, { asteroid, elevator }) {
  for (const content of WORLD_CONTENT) {
    if (!elevator && (content.root === 'elevator' || content.root.startsWith('Interior_'))) continue;
    const root = content.root === 'asteroid' ? asteroid
      : content.root === 'elevator' ? elevator : world.getObjectByName(content.root);
    if (!root) throw new Error(`Missing world content: ${content.id} (${content.root})`);
    zones.register(content.zone, root, {
      contentId: content.id,
      decorative: content.kind === 'decoration',
      localBounds: root.userData.worldLocalBounds ?? null,
      // Do not infer wall occlusion from a floor number: windows and shafts stay open.
      margin: 3,
    });
  }
}
