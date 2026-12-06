export const names=['A','B','C','D','E'];
export const sites=[[1,1],[7,1],[7,7],[1,7],[4,4]];
export const rates=[1,3,1,2,1];
export const available=[0,4,8,12,16];
export const samples=Object.freeze({corner:[30,0,0,0,0],core:[0,0,0,0,30],work:[4,4,4,4,0]});
export const stations=Object.freeze({Center:{serial:'CL-CT-16',parts:[[2,2,4,6],[4,2,6,6]]},Corner:{serial:'CL-CR-16',parts:[[0,0,2,4],[2,0,4,4]]},Covered:{serial:'CL-CV-16',parts:[[2,2,4,6],null]}});
export function weight(mode,value){
    if(!Number.isInteger(value)||value<0||value>30||(mode==='work'&&!available.includes(value)))throw Error('权牌须来自本班真权架');
    return value;
}
