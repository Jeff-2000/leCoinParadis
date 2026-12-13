function initReservation(){
  const main=document.querySelector('main[data-stage]');
  if(!main)return;
  main.querySelector('#checkout-error')?.focus();
  const timer=main.querySelector('[data-deadline]');
  if(timer){
    const deadline=Date.parse(timer.dataset.deadline);
    const tick=()=>{
      const left=Math.max(0,Math.ceil((deadline-Date.now())/1000));
      const display=document.querySelector('[data-deadline]');
      if(display)display.textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
      if(left)setTimeout(tick,1000);
    };
    tick();
  }
  // Transfer only a fixture method or party size across the language jump.
  const key='cp-selection-'+main.dataset.task;
  try{
    const previous=sessionStorage.getItem(key);
    sessionStorage.removeItem(key);
    if(previous){
      const [stage,party,method,focus,blank]=JSON.parse(previous);
      if(main.dataset.stage===stage){
        if(blank && main.querySelector('#email'))main.querySelector('#email').value='';
        if(focus)main.querySelectorAll('input,button,a')[focus-1]?.focus();
        if(party&&main.querySelector('#party'))main.querySelector('#party').value=party;
        for(const input of main.querySelectorAll('[name=method]'))input.checked=input.value===method;
      }
    }
    let focus=0;
    main.addEventListener('focusin',e=>{focus=[...main.querySelectorAll('input,button,a')].indexOf(e.target)+1});
    document.addEventListener('click',event=>{
      if(event.target.closest('[data-shell-language]'))sessionStorage.setItem(key,JSON.stringify([
        main.dataset.stage,main.querySelector('#party')?.value,main.querySelector('[name=method]:checked')?.value,focus,main.querySelector('#email')?.value===''
      ]));
    },true);
  }catch{/* Browser storage is optional. */}
}
if(document.readyState!=='complete')window.addEventListener('load',initReservation);
else initReservation();
