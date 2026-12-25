/* global __CPS_SHARE__ */
/**
 * 這一版是給誰玩的。
 *
 * - 自己家的（預設）：什麼都在，包括照他的玩具畫的主角、他喜歡的角色名、他自己的名字。
 * - 給別人的（SHARE）：`npm run app:build -- --empty`、`npm run play -- --empty`。
 *   拿掉只對自家有意義的、還有用到別人角色的東西。家裡那一版一個字都不會變。
 *
 * 開關怎麼進來：瀏覽器那邊由 vite.config.ts 的 define 換掉；Node 這邊（打包、試玩、測試）在載入別的模組**之前**
 * 先寫 globalThis.__CPS_SHARE__ = true。
 *
 * 字庫要拿掉哪些字、哪些語詞在 server/share-library.mjs：那份名單本身就是別人的角色名，不能跟著打包進 App。
 */
export const SHARE = typeof __CPS_SHARE__ !== 'undefined' && __CPS_SHARE__ === true

/**
 * 只留在自己家的主角。這兩位是爸爸拍他的變形玩具、在 Studio 做成的（2026-11-27）：造型是玩具公司的，
 * 自己玩沒關係，給別人用就不行。以後再用市售玩具、卡通做主角，也要加進來。
 */
export const HOME_HEROES = ['flyking', 'trainmachine']

/** 照家人畫的主角，名單上寫的是家裡的叫法；給別人的版本照他們在故事裡的身分叫 */
export const SHARE_NAMES = { eric: '爸爸', three: '媽媽' }

/** 有他們出場的故事（tests/share.test.mjs 會跟 src/story/scenes/ 對，漏一本就擋下來） */
export const HOME_STORIES = ['flyking', 'clockchase', 'eggorder']
