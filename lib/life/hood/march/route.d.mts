export type MarchRun={
 x:number;y:number;t:number;mode:string;heat:number;lit:number;cool:number
 crew:{x:number;y:number;joined:boolean;i:number}[];signals:number;checkpoint:number
 hidden:boolean;rescueUsed:boolean;grace:number;stamina:number;fails:number
}
export function createRun(seed?:number):MarchRun
export function tick(run:MarchRun,dt:number,dx:number,dy:number,fast:boolean):void
export function count(run:MarchRun):number
export function retry(run:MarchRun):void
export function ignite(run:MarchRun):void
export declare const goal:number
export function clamp(v:number,l:number,h:number):number
export function follower(run:MarchRun,index:number):{x:number;y:number;d:number}
