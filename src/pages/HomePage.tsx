import { BrandMark } from '../components/BrandMark';
import { ChevronRight } from 'lucide-react';
import { AlmIcon } from '../components/AlmIcon';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../AppContext';
import { AppShell } from '../components/AppShell';

export function HomePage() {
  const navigate = useNavigate();
  const { favorites } = useApp();
  const heroImage=`${import.meta.env.BASE_URL}home-pasta-alla-norma.webp`;
  const pantryImage=`${import.meta.env.BASE_URL}home-pantry-v2.png`;
  const photoImage=`${import.meta.env.BASE_URL}home-photo-recipe.png`;
  const openLibraryCategory=(category:string)=>navigate(`/mis-recetas?category=${encodeURIComponent(category)}`);
  const specialCategories=[
    {title:'Alta cocina',subtitle:'Platos especiales y más técnicos',note:'Plato fino,\nlo tengo fichado ♡',image:`${import.meta.env.BASE_URL}library/lib-haute-source-018.webp`},
    {title:'Postres',subtitle:'Entra directo al apartado dulce',note:'Dulce final,\nsin complicarte ♡',image:`${import.meta.env.BASE_URL}library/lib-066.webp`},
    {title:'Cócteles',subtitle:'Con o sin alcohol, ya filtrado',note:'Copa lista,\ncon buen gusto ♡',image:`${import.meta.env.BASE_URL}library/lib-151.webp`}
  ];

  return <AppShell>
    <section className="alm-home">
      <button className="alm-standard-cta" onClick={()=>navigate('/antojo')} aria-label="¿Qué comemos hoy? Abrir modo receta">
        <img className="alm-standard-cta-bg" src={heroImage} alt="Pasta alla Norma con berenjena, tomate, albahaca y queso"/>
        <span className="alm-standard-cta-overlay"/>
        <span className="alm-standard-cta-content">
          <span className="alm-standard-brand-row"><BrandMark variant="light"/><span className="alm-hand">Buenas recetas,<br/>mejores momentos ♡</span></span>
          <strong>¿Qué comemos hoy?</strong>
          <small>Tu asistente de cocina, siempre contigo.</small>
        </span>
        <span className="alm-standard-cta-arrow" aria-hidden="true"><ChevronRight size={24}/></span>
      </button>


      <section className="alm-primary-actions" aria-label="Formas principales de cocinar">
        <button className="alm-action-card pantry" onClick={()=>navigate('/despensa')}>
          <img src={pantryImage} alt="Despensa tradicional con tarros y productos"/>
          <span className="alm-action-overlay"/>
          <span className="alm-card-note alm-hand">Con lo que tienes,<br/>se comen cosas increíbles ♡</span>
          <span className="alm-action-copy"><strong>Abre la despensa</strong><small>Dime qué tienes y te doy ideas</small></span>
          <span className="alm-card-arrow" aria-hidden="true"><ChevronRight size={22}/></span>
        </button>
        <button className="alm-action-card photo" onClick={()=>navigate('/foto')}>
          <img src={photoImage} alt="Plato preparado para analizar por foto o vídeo"/>
          <span className="alm-action-overlay"/>
          <span className="alm-card-note alm-hand">Una foto también<br/>puede ser una receta ♡</span>
          <span className="alm-media-actions" aria-hidden="true"><span><AlmIcon name="camera" size={20}/></span><span><AlmIcon name="play" size={20}/></span></span>
          <span className="alm-action-copy"><strong>Foto/Video Receta</strong><small>Haz una foto o un vídeo y cocina con ella</small></span>
          <span className="alm-card-arrow" aria-hidden="true"><ChevronRight size={22}/></span>
        </button>
      </section>

      <section className="alm-quick" aria-label="Más opciones">
        <div className="alm-section-title"><h2>Más a tu alcance</h2><span className="alm-hand alm-section-note">Todo lo que necesitas,<br/>a un toque ♡</span></div>
        <div className="alm-quick-grid">
          <button onClick={()=>navigate('/mis-recetas?tab=favorites')}><span><AlmIcon name="heart" size={25}/></span><b>Favoritos</b>{favorites.length>0&&<em>{favorites.length}</em>}</button>
          <button onClick={()=>navigate('/mis-recetas')}><span><AlmIcon name="book" size={25}/></span><b>Mis recetas</b></button>
          <button onClick={()=>navigate('/tecnicas')}><span><AlmIcon name="chef" size={25}/></span><b>Técnicas</b></button>
          <button onClick={()=>navigate('/lista-compra')}><span><AlmIcon name="cart" size={25}/></span><b>Lista de compra</b></button>
          <button onClick={()=>navigate('/ajustes')}><span><AlmIcon name="settings" size={25}/></span><b>Ajustes</b></button>
        </div>
      </section>

      <section className="alm-special-library" aria-label="Categorías especiales">
        <div className="alm-section-title"><h2>También apetece</h2><span className="alm-hand alm-section-note">Dulce, copa o plato fino,<br/>lo tengo fichado ♡</span></div>
        <div className="alm-special-grid">
          {specialCategories.map(item=>
            <button key={item.title} type="button" onClick={()=>openLibraryCategory(item.title)} aria-label={`Abrir ${item.title}`}>
              <img className="alm-special-photo" src={item.image} alt={`Ejemplo de ${item.title}`}/>
              <span className="alm-special-note alm-hand">{item.note}</span>
              <span className="alm-special-overlay"/>
              <span className="alm-special-copy"><strong>{item.title}</strong><small>{item.subtitle}</small></span>
              <span className="alm-special-arrow" aria-hidden="true"><ChevronRight size={23}/></span>
            </button>
          )}
        </div>
      </section>
      <footer className="alm-home-footer"><span className="alm-hand">Cocinar bien también es vivir mejor ♡</span><span className="alm-hand">¡A la buena mesa, mejores historias! ♡</span></footer>
    </section>
  </AppShell>;
}
