/** The control room's areas (CRM 1 §3; Studio added 4.11.2026, owner: "I don't see any video studio"; Research 10.11.2026, owner: "easy access, click only"): eight WORK areas ordered by what the owner does, then the TOOLS. */
export const SECTIONS=[
 {key:'overview',label:'Desk',hint:'What needs you now'},
 // 17.11.2026: the audience is the second area
 {key:'audience',label:'Audience',hint:'Visitors, places, clicks, games'},
 // 24.11.2026: the owner's campaign area — build, run and measure marketing by topic
 {key:'campaigns',label:'Campaigns',hint:'Build, run and measure marketing'},
 {key:'clubs',label:'Clubs',hint:'Research, readiness, publish'},
 {key:'research',label:'Research',hint:'New clubs, one yes at a time'},
 {key:'players',label:'Players',hint:'Positions, prices, duplicates'},
 {key:'games',label:'Games',hint:'Every gate, every club'},
 // 18.12.2026: the owner's LIFE desk — play, rehearse, reports, city maps, secrets (rule life-admin-desk)
 {key:'life',label:'LIFE',hint:'Play, rehearse, reports, maps'},
 {key:'studio',label:'Studio',hint:'Football Stories films'},
 {key:'shop',label:'Shop',hint:'Printify products, what is on sale'},
 {key:'market',label:'Market',hint:'Shirts, offers, reports'},
 {key:'community',label:'Community',hint:'Fan contributions'},
] as const
export const TOOLS=[
 {key:'data',label:'Sources & research',hint:'Collect, parse, stage'},
 {key:'operations',label:'Operations',hint:'Runs, storage, schedules'},
 {key:'advertising',label:'Advertising',hint:'Banners, the top ad, DUBID & OFFSIDES'},
 {key:'settings',label:'Settings',hint:'Features, LIFE display, access'},
] as const
export type Section=typeof SECTIONS[number]['key']|typeof TOOLS[number]['key']|'more'
