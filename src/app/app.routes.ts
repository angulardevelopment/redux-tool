import { TodoListComponent } from "./todo-list/todo-list.component";
import { ListComponent } from "./list/list.component";
import { Routes } from "@angular/router";
import { TextFormattingToolbar } from "./text-formatting-toolbar/text-formatting-toolbar";
import { GeminiKeynoteComponent } from "./gemini-keynote/gemini-keynote.component";

export const routes: Routes = [
    {
        path: '',
        redirectTo: 'gemini4-keynote',
        pathMatch: 'full'
    },
    {
        path: 'gemini4-keynote',
        component: GeminiKeynoteComponent
    },
    {
        path: 'todo',
        component: TodoListComponent
    },
    {
        path: 'list',
        component: ListComponent
    },
    {
        path: 'toolbar',
        component: TextFormattingToolbar
    }
];
