import {createContext,useContext,type ReactNode} from 'react';
export type PreviewUser={id:string;email:string;name:string;role:'admin'};
type Identity={user:PreviewUser;expiresAt:number;stableUrl:string|null};
const Context=createContext<Identity|null>(null);
export const usePreviewIdentity=()=>useContext(Context);
// Legacy wrapper retained for imports. It never fabricates an admin identity.
export function PreviewIdentity({children}:{children:ReactNode}){return <Context.Provider value={null}>{children}</Context.Provider>}
