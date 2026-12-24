export const append = (params: URLSearchParams) => { params.append("key", "value") }
export const remove = (params: URLSearchParams) => { params.delete("key") }
export const set = (params: URLSearchParams) => { params.set("key", "value") }
export const sort = (params: URLSearchParams) => { params.sort() }
