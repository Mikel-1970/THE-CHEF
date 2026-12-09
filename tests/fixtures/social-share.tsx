import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { SocialShareDialog } from '../../src/components/SocialShareDialog';
import { chefLibrary, libraryImage } from '../../src/data/library';
import '../../src/styles.css';

const params = new URLSearchParams(location.search);
const recipe = chefLibrary.find(item => item.id === params.get('recipe')) ?? chefLibrary[0];
const servings = Number(params.get('servings')) || recipe.baseServings;

function Fixture() {
  const [open, setOpen] = useState(false);
  return <main>
    <button type="button" onClick={() => setOpen(true)}>Compartir</button>
    {open && <SocialShareDialog recipe={recipe} servings={servings}
      imageUrl={libraryImage(recipe.id)} onClose={() => setOpen(false)} onPdf={() => setOpen(false)} />}
  </main>;
}

createRoot(document.getElementById('root')!).render(<Fixture />);
