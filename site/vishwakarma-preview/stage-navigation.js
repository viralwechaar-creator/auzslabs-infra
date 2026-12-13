export function stageNavigation(section,sticky,points,allowScroll,onJump) {
  const measure = ()=>{
    const top = Number.parseFloat(getComputedStyle(sticky).top) || 0;
    const rect = section.getBoundingClientRect();
    const height = sticky.offsetHeight;
    const travel = Math.max(1,section.offsetHeight-height);
    return {top,rect,travel,progress:Math.max(0,Math.min(1,(top-rect.top)/travel))};
  };

  function jump(index) {
    onJump(points[index]);
    if (!allowScroll()) return;
    const {top,rect,travel}=measure();
    scrollTo({top:scrollY+rect.top-top+travel*points[index],behavior:'smooth'});
  }

  return {measure,jump};
}
