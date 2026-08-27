// 前台 API 客户端：复用共享封装（@hublit/api-client）。
// api-client 同时提供具名导出 api 与默认导出，这里两种形式都再导出，供不同消费方式使用。
export { api } from '@hublit/api-client'
export { default } from '@hublit/api-client'
