// <s-product-model> — loads Shopify's model-viewer UI for its 3D model and registers the product's models with Shopify-XR so "View in your space" buttons launch AR.
class SProductModel extends HTMLElement {
  #ui;

  connectedCallback() {
    const loadFeatures = window.Shopify?.loadFeatures;
    if (typeof loadFeatures !== 'function') return;

    loadFeatures([
      {
        name: 'model-viewer-ui',
        version: '1.0',
        onLoad: (error) => {
          if (error) return;
          const viewer = this.querySelector('model-viewer');
          if (viewer && window.Shopify?.ModelViewerUI && !this.#ui) {
            this.#ui = new window.Shopify.ModelViewerUI(viewer);
          }
        },
      },
      {
        name: 'shopify-xr',
        version: '1.0',
        onLoad: (error) => {
          if (error) return;
          const data = this.querySelector('script[data-xr-models]');
          if (!data) return;
          const setup = () => {
            if (!window.ShopifyXR) {
              document.addEventListener('shopify_xr_initialized', setup, { once: true });
              return;
            }
            window.ShopifyXR.addModels(JSON.parse(data.textContent));
            window.ShopifyXR.setupXRElements();
          };
          setup();
        },
      },
    ]);
  }
}

if (!customElements.get('s-product-model')) customElements.define('s-product-model', SProductModel);
