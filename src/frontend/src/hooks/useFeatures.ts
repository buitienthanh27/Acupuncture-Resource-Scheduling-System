import { createContext, useContext } from 'react'

export type Features = { simulation: boolean; history: boolean; services: boolean; allocation: boolean }
const defaults = { simulation: true, history: true }
export const FeaturesContext = createContext<Partial<Features> & { failed?: boolean }>(defaults)
export const useFeatures = () => useContext(FeaturesContext)
