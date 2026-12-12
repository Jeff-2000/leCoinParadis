export const appearanceKey = 'cp-shell-appearance';

// Runs before paint. Only an explicit choice is saved, in the current tab.
export const appearanceScript = `try{var mode=sessionStorage.getItem("${appearanceKey}");if(mode==="light"||mode==="dark")document.documentElement.dataset.theme=mode}catch{}`;
