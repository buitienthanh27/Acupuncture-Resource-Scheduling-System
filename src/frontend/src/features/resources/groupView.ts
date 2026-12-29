export type GroupTab = 'details' | 'templates' | 'rules'
export type GroupView = { query: string; status: string; code: string; tab: GroupTab }
export const initialGroupView: GroupView = { query: '', status: '', code: '', tab: 'details' }
