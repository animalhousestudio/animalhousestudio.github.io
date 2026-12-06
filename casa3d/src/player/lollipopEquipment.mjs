// Session inventory is independent of the temporary stowed or hidden pose.
export function createLollipopEquipment({ matches = node => node.name === 'ATTACH_L_Lollipop_Grip' || node.name.startsWith('PROP_L_Lollipop_') } = {}) {
  let equipped = false;
  let suppressed = false, stow = 0;
  let attachments = [];
  let grips = [];
  function apply() {
    for (const node of attachments) node.visible = equipped && !suppressed && stow < 1;
    for (const { node, scale } of grips) node.scale.copy(scale).multiplyScalar(1 - stow);
  }
  return {
    get equipped() { return equipped; },
    attach(root) {
      attachments = [];
      root.traverse(node => {
        if (matches(node)) attachments.push(node);
      });
      grips = attachments.filter(node => {
        for (let parent = node.parent; parent; parent = parent.parent) {
          if (attachments.includes(parent)) return false;
        }
        return true;
      }).map(node => ({ node, scale: node.scale.clone() }));
      apply();
      return attachments.length;
    },
    collect() {
      if (equipped) return false;
      equipped = true; apply();
      return true;
    },
    setStowProgress(value) {
      if (value === stow) return;
      stow = value;
      apply();
    },
    setSuppressed(value) { suppressed = Boolean(value); apply(); },
  };
}
