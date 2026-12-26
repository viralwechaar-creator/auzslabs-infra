// Preview-only stand-ins for Shopify platform modules (no store backend in theme preview).
export class PageViewEvent extends Event{constructor(){super('page-view')}}
export class CollectionUpdateEvent extends Event{constructor(){super('collection-update')}}
export class SearchUpdateEvent extends Event{constructor(){super('search-update')}}
export class ProductSelectEvent extends Event{constructor(){super('product-select')}}
export function createViewEventElement(){return class extends HTMLElement{connectedCallback(){}disconnectedCallback(){}}}
export const partials={async render(){},async refresh(){}};
