import { Routes } from '@angular/router';
import { ItemDetail } from './item-detail/item-detail';
import { ItemForm } from './item-form/item-form';
import { ItemList } from './item-list/item-list';
import { NotFound } from './not-found/not-found';

export const routes: Routes = [
  { path: '', component: ItemList, title: 'Kölcsönkamra' },
  { path: 'items/new', component: ItemForm, title: 'Új tárgy – Kölcsönkamra' },
  { path: 'items/:id', component: ItemDetail, title: 'Adatlap – Kölcsönkamra' },
  {
    path: 'about',
    // Lusta betöltés: a kódja csak akkor töltődik le, ha valaki megnyitja.
    loadComponent: () => import('./about/about').then((module) => module.About),
    title: 'A kamráról – Kölcsönkamra',
  },
  // Minden más cím ide jut, ezért ez az utolsó.
  { path: '**', component: NotFound, title: 'Nincs ilyen oldal – Kölcsönkamra' },
];
