// A new Pokémon's pictures come out one by one. Until the one from Pokémon HOME is there its artwork stands in, and where
// there is none at all nothing shows instead of a broken picture. Runs before React, which misses what fails before it.
export const LOST_PICTURES_SCRIPT = `(function(){
var tried={};
document.addEventListener("error",function(e){
var i=e.target;if(!i||i.tagName!=="IMG")return;
var m=/^(.*\\/other\\/)home\\/(\\d+\\.png)$/.exec(i.src);
if(m&&!tried[i.src]){tried[i.src]=1;i.src=m[1]+"official-artwork/"+m[2]}else i.setAttribute("data-lost","");
},true);
document.addEventListener("load",function(e){if(e.target&&e.target.tagName==="IMG")e.target.removeAttribute("data-lost")},true);
})()`;
