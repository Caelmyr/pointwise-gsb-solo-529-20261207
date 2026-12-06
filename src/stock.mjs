export const names=['A','B','C','D','E'];
export const sites=[[1,1],[7,1],[7,7],[1,7],[4,4]];
export const rates=[1,3,1,2,1];
export const available=[0,4,8,12,16];
export const samples=Object.freeze({corner:[30,0,0,0,0],core:[0,0,0,0,30],work:[4,4,4,4,0]});
export const stations=Object.freeze({Center:{serial:'CL-CT-16',parts:[[2,2,4,6],[4,2,6,6]]},Corner:{serial:'CL-CR-16',parts:[[0,0,2,4],[2,0,4,4]]},Covered:{serial:'CL-CV-16',parts:[[2,2,4,6],null]}});
// 公开的当地附加密度双情景：底密度恒1，两片额外密度+1，闭边重合无面积
export const scenarios=Object.freeze({
    Center:{label:'Center 情景',parts:[[2,2,4,6],[4,2,6,6]]},
    Corner:{label:'Corner 情景',parts:[[0,0,2,4],[2,0,4,4]]}
});
// L1 复验独立台族：几何边界与同名情景一致，但每台必须独立逐片实读
export const l1Stations=Object.freeze({
    CenterL1:{serial:'CL2-CT-L1',label:'Center · L1复验',parts:[[2,2,4,6],[4,2,6,6]]},
    CornerL1:{serial:'CL2-CR-L1',label:'Corner · L1复验',parts:[[0,0,2,4],[2,0,4,4]]},
    CoveredL1:{serial:'CL2-CV-L1',label:'Covered · L1复验',parts:[[2,2,4,6],null]}
});
export const dualDefaultLimits=Object.freeze({cost:10,loss:20});
export const l1AcceptLoss=16;
export function weight(mode,value){
    if(!Number.isInteger(value)||value<0||value>30||(mode==='work'&&!available.includes(value)))throw Error('权牌须来自本班真权架');
    return value;
}
