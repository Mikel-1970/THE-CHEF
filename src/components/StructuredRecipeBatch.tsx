import {useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {useApp} from '../AppContext';
import type {Recipe} from '../domain/types';
import {getAllRecipes} from '../services/recipeCatalog';
import {readRecipeFile} from '../services/recipeImport';
import {checkStructuredRecipeDuplicate,parseStructuredRecipe} from '../services/structuredRecipeImport';

type Row={file:string;recipe?:Recipe;duplicate?:string;similar?:string;error?:string};

export function StructuredRecipeBatch(){
  const {saveImportedRecipes}=useApp();
  const [rows,setRows]=useState<Row[]>([]);
  const [approved,setApproved]=useState<Set<string>>(new Set());
  const [saved,setSaved]=useState<Recipe[]>([]);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const lock=useRef(false);
  const selectable=(row:Row)=>row.recipe&&!row.duplicate&&(!row.similar||approved.has(row.recipe.id));
  const read=async(files:File[])=>{
    if(lock.current||!files.length)return;
    if(files.length>100||files.some(file=>!file.name.toLowerCase().endsWith('.txt')||file.size>64_000)){
      setError('Selecciona hasta 100 fichas TXT de hasta 64 kB cada una. Descomprime el ZIP antes de seleccionarlas.');
      return;
    }
    lock.current=true;
    setBusy(true);setError('');setSaved([]);setRows([]);setApproved(new Set());
    try{
      const catalog=getAllRecipes();
      const draftRows:Row[]=[];
      for(const file of files){
        try{
          const text=await readRecipeFile(file,()=>{});
          const recipe=parseStructuredRecipe(text,'batch-import-'+crypto.randomUUID());
          const {exact,similar}=checkStructuredRecipeDuplicate(recipe,catalog);
          draftRows.push({file:file.name,recipe,duplicate:exact?.title,similar:similar?.title});
          if(!exact)catalog.push(recipe);
        }catch(error){
          draftRows.push({file:file.name,error:error instanceof Error?error.message:'Ficha no válida.'});
        }
      }
      setRows(draftRows);
    }finally{lock.current=false;setBusy(false);}
  };
  const save=()=>{
    if(lock.current)return;
    lock.current=true;setError('');
    try{
      const catalog=getAllRecipes();
      const next=rows.filter(selectable).map(row=>row.recipe!).filter(recipe=>{
        if(checkStructuredRecipeDuplicate(recipe,catalog).exact)return false;
        catalog.push(recipe);
        return true;
      });
      if(!next.length)throw Error('Las fichas seleccionadas ya existen en la biblioteca.');
      saveImportedRecipes(next);
      const ids=new Set(next.map(recipe=>recipe.id));
      setSaved(next);
      setRows(rows.filter(row=>!row.recipe||!ids.has(row.recipe.id)));
    }catch(error){setError(error instanceof Error?error.message:'No se ha podido guardar el lote.');}
    finally{lock.current=false;}
  };
  return <section className="import-source-card">
    <h2>Importar lote de fichas preparadas</h2>
    <p>Selecciona los archivos TXT descomprimidos, una ficha por archivo. Se conservan sus cantidades, pasos y fuente. Puedes preparar la foto más tarde desde cada ficha.</p>
    <label>Fichas TXT del lote
      <input type="file" accept=".txt,text/plain" multiple disabled={busy} onChange={event=>{
        const files=Array.from(event.currentTarget.files??[]);
        event.currentTarget.value='';
        void read(files);
      }}/>
    </label>
    {busy&&<p role="status">Validando las fichas del lote…</p>}
    {rows.length>0&&<>
      <p>{rows.filter(selectable).length} listas · {rows.filter(row=>row.duplicate).length} ya incluidas · {rows.filter(row=>row.similar).length} para revisar · {rows.filter(row=>row.error).length} rechazadas</p>
      <details>
        <summary>Ver fichas y coincidencias</summary>
        <ul>{rows.map((row,index)=><li key={row.recipe?.id??index}>
          <strong>{row.recipe?.title??row.file}</strong>
          {row.error&&<span> · {row.error}</span>}
          {row.duplicate&&<span> · Ya existe «{row.duplicate}»</span>}
          {row.recipe&&row.similar&&<label><input type="checkbox" checked={approved.has(row.recipe.id)} onChange={event=>{
            const next=new Set(approved);
            if(event.target.checked)next.add(row.recipe!.id);else next.delete(row.recipe!.id);
            setApproved(next);
          }}/> Incorporar como distinta de «{row.similar}»</label>}
        </li>)}</ul>
      </details>
      <button type="button" className="primary-button" disabled={!rows.some(selectable)} onClick={save}>Guardar lote en Mis recetas</button>
    </>}
    {saved.length>0&&<p role="status">{saved.length} fichas guardadas en este dispositivo. <Link to="/mis-recetas">Abrir Mis recetas</Link></p>}
    {error&&<p role="alert">{error}</p>}
  </section>;
}
