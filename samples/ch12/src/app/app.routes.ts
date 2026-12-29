import { Routes } from '@angular/router';
import { caretakerGuard } from './caretaker-guard';
import { ItemDetail } from './item-detail/item-detail';
import { ItemForm } from './item-form/item-form';
import { ItemList } from './item-list/item-list';
import { LoginForm } from './login-form/login-form';
import { NotFound } from './not-found/not-found';

export const routes: Routes = [
  { path: '', component: ItemList, title: 'Kölcsönkamra' },
  {
    // Az items/:id előtt kell állnia, különben a „new” szót azonosítónak nézné.
    path: 'items/new',
    component: ItemForm,
    // Az őr dönti el, megnyílhat-e az oldal.
    canActivate: [caretakerGuard],
    title: 'Új tárgy – Kölcsönkamra',
  },
  { path: 'items/:id', component: ItemDetail, title: 'Adatlap – Kölcsönkamra' },
  { path: 'login', component: LoginForm, title: 'Belépés – Kölcsönkamra' },
  {
    path: 'about',
    // Lusta betöltés: a kódja csak akkor töltődik le, ha valaki megnyitja.
    loadComponent: () => import('./about/about').then((module) => module.About),
    title: 'A kamráról – Kölcsönkamra',
  },
  // Minden más cím ide jut, ezért ez az utolsó.
  { path: '**', component: NotFound, title: 'Nincs ilyen oldal – Kölcsönkamra' },
];
