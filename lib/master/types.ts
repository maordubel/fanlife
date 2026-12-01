/** `contentHash` fingerprints the excerpt; a reviewed source whose content later changes keeps its review and parks the new
 * snapshot in `incoming` until a person re-reviews it (audit A13). */
export type Source={id:string;title:string;url:string;excerpt:string;reviewed:boolean;retrievedAt:string;contentHash?:string;incoming?:{excerpt:string;retrievedAt:string;contentHash:string}}
/** A research finding with a STABLE id (field+value+sources), so a decision never lands on the wrong row (audit A11).
 * `decision` is the research decision only — it is not a pack fact; packs change through a build. */
export type Finding={id?:string;field:string;value:string;sources:string[];approved:boolean;decision?:'approved'|'rejected'|'deferred';decidedAt?:string;reason?:string
 /** lineage (audit F06): the adapter that first proposed it, every adapter that still produces it, first/last run */
 adapter?:string;lineage?:{adapters:string[];firstRunId:string;lastRunId:string;lastSeenAt:string}
 /** set when the adapter(s) behind a pending finding stop producing it — kept as history, not offered for decision */
 superseded?:{at:string;runId:string;adapter:string;reason:string}
 /** what a game needs from the row, read from the source (names as written; unknown stays null) — only `player` feeds a pack today */
 record?:FindingRecord
 archiveLink?:{state:'linked'|'ambiguous'|'unresolved';canonicalId:string|null}
 archiveMatch?:import('@/lib/research/archive-readers').ReportedMatch}
export type FindingRecord={kind:'player';name:string;sourceUrl?:string;seasons?:string|null;positions?:string[];fromYear?:number|null;toYear?:number|null;seasonStats?:import('@/lib/research/archive-readers').ReportedStat[]}
/**
 * `status`/`gates` are PUBLICATION state — changed only by the owner's clicks (clubs/update, open-playable).
 * `research` is the research layer's own status (audit F05): research never moves `status`.
 */
export type ResearchStatus={state:'collected'|'needs-review';lastRunId:string;lastAdapter:string;at:string}
export type Club={id:string;name:string;city:string;country:string;initials:string;primary:string;secondary:string;status:'research'|'review'|'live'|'paused';version:number;gates:number[];sources:Source[];findings:Finding[];gaps:string[];research?:ResearchStatus;/** set when the owner himself opens the club to fans in the control room (owner hold, 14.11.2026) */ownerOpenedAt?:string}
export type Job={id:string;clubId:string;query:string;title?:string;adapter?:string;status:'queued'|'running'|'completed'|'failed';attempts:number;createdAt:string;startedAt?:string;error?:string;lease?:string;baseVersion?:number}
export type State={schemaVersion:1;revision:number;clubs:Club[];jobs:Job[];audit:AuditEntry[];upstream:{installed:string;latest:string;behind:number;checkedAt:string;url:string}|null;/** written by the removed voxel display admin (until 1.12.2026); old stores may still carry it */lifeDisplay?:unknown;ads?:import('@/lib/top-ad').TopAdSetting;features?:Partial<import('@/lib/features').Features>}
/** Who did it (actor + role, audit F19), to what, the value before and after, and why (audit A12). Old entries carry only at/action/target/detail. */
export type AuditEntry={at:string;action:string;target:string;detail:string;actor?:string;role?:string;before?:string;after?:string;reason?:string}
export const GATES=[
[1,'All-time XI','/xi','Build the team that defines your club.'],[2,'Trivia wing','/trivia','Twelve questions. A whole history.'],[3,'The line-up','/lineup','Rebuild the eleven from a real match.'],[4,'Kit builder','/kits/build','Reconstruct a shirt from memory.'],[5,'The shirt collection','/kits','Explore the colours and collect the shirts.'],[6,'Memory','/memory','Find the pairs. Remember the people.'],[7,'Terrace vote','/polls','Pick your side in the big debates.'],[8,'The goal','/goal','Reconstruct the moment that changed everything.'],[9,'Royal Rumble','/royal-rumble','Build your five. Play the match.'],[10,'Blind Cow','/blind-cow','Uncover the player through historical clues.'],[11,'The derby','/derby','The rivalry that lives beyond the whistle.'],[12,'Living archive','/archive','Dig into the history and follow the connections.'],[13,'Timeline','/timeline','Put a lifetime of memories in order.']
] as const
export const EXTRAS=[['LIFE','/master/life','The open neighbourhood: a supporter\'s whole life, in 3D.'],['Club museum','/hapoel','Players, honours and history.'],['Away days','/away-days','Follow the team across borders.'],['Supporter groups','/stand','Create a stand and invite a second tester.'],['Personal card','/tik','Local profile and progress.'],['Your closet','/kits/closet','Collect and photograph shirts.'],['The market','/kits/market','Trade with another local tester.'],['The auction','/kits/auction','Bidding and auctions.'],['Collector administration','/kits/admin','All original management tools.'],['Activity statistics','/qa/stats','Local gameplay measurement.']] as const
