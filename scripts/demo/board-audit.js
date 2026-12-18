// Browser and Windows check run this same expression against rendered desk controls.
(()=>{
  const failures=[]
  function luminance(color){
    const [r,g,b]=color.match(/[\d.]+/g).slice(0,3).map(n=>Number(n)/255)
      .map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4)
    return .2126*r+.7152*g+.0722*b
  }
  for(const el of document.querySelectorAll('main button,main button strong,main button small,main h1,main h2,main a')){
    if(!el.offsetHeight||el.closest(':disabled')||!el.innerText.trim())continue
    let parent=el
    while(parent&&getComputedStyle(parent).backgroundColor==='rgba(0, 0, 0, 0)')parent=parent.parentElement
    const bg=parent?getComputedStyle(parent).backgroundColor:'rgb(255,255,255)'
    const css=getComputedStyle(el)
    const a=luminance(css.color),b=luminance(bg)
    const ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05)
    if(ratio<4.5)failures.push([el.tagName,css.color,bg,ratio.toFixed(2)])
    if(el.matches('button')&&el.offsetHeight<48)failures.push(['height',el.className,el.offsetHeight])
  }
  return [...new Set(failures.map(x=>JSON.stringify(x)))]
})()
