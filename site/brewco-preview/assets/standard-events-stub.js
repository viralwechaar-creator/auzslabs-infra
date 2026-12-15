// Preview stand-in for Shopify's storefront analytics module (no tracking in the preview).
class E extends Event { constructor(t='preview',d){super(t);this.detail=d;} }
export class PageViewEvent extends E {}
export class CollectionUpdateEvent extends E {}
export class SearchUpdateEvent extends E {}
export class ProductSelectEvent extends E {}
export function createViewEventElement(){ return class extends HTMLElement { connectedCallback(){} disconnectedCallback(){} }; }
export default {};
