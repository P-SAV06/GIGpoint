import React, { useState, useEffect } from 'react';
import { api, Product, HardwareInfo } from './api/client';
import { Header } from './components/Header';
import { Sidebar, AppView } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { ProductsView } from './components/ProductsView';
import { MediaLibraryView } from './components/MediaLibraryView';
import { AiAnalysisView } from './components/AiAnalysisView';
import { CreativeStudioView } from './components/CreativeStudioView';
import { GeneratedContentView } from './components/GeneratedContentView';
import { QaApprovalView } from './components/QaApprovalView';
import { PublishReadyView } from './components/PublishReadyView';
import { SettingsView } from './components/SettingsView';
import { ProductFormModal } from './components/ProductFormModal';
import { Package, Plus } from 'lucide-react';

export const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<AppView>('dashboard');
  const [hardware, setHardware] = useState<HardwareInfo | null>(null);
  const [loadingHardware, setLoadingHardware] = useState<boolean>(true);
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState<boolean>(true);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);

  // Load hardware information
  useEffect(() => {
    const loadHardware = async () => {
      try {
        setLoadingHardware(true);
        const data = await api.getHardware();
        setHardware(data);
      } catch (err) {
        console.error('Failed to load hardware:', err);
      } finally {
        setLoadingHardware(false);
      }
    };
    loadHardware();
  }, []);

  // Load product catalog
  const loadProducts = async () => {
    try {
      setLoadingProducts(true);
      const data = await api.getProducts();
      setProducts(data);
      if (data.length > 0 && !selectedProductId) {
        setSelectedProductId(data[0].id);
      }
    } catch (err) {
      console.error('Failed to load products:', err);
    } finally {
      setLoadingProducts(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  // Load selected product details
  const loadSelectedProduct = async (id: string) => {
    try {
      const data = await api.getProduct(id);
      setSelectedProduct(data);
    } catch (err) {
      console.error('Failed to load product details:', err);
    }
  };

  useEffect(() => {
    if (selectedProductId) {
      loadSelectedProduct(selectedProductId);
    } else {
      setSelectedProduct(null);
    }
  }, [selectedProductId]);

  const handleProductCreated = (product: Product) => {
    setProducts((prev) => [product, ...prev]);
    setSelectedProductId(product.id);
    setCurrentView('studio');
  };

  const publishReadyCount = products.filter((p) => p.status === 'PUBLISH_READY').length;

  return (
    <div className="h-screen w-screen flex flex-col bg-[#FAF9F6] text-[#172033] font-sans overflow-hidden select-none">
      {/* Frosted Top Bar Header */}
      <Header
        hardware={hardware}
        loadingHardware={loadingHardware}
        products={products}
        selectedProductId={selectedProductId}
        onSelectProduct={(id) => setSelectedProductId(id)}
        onOpenSettings={() => setCurrentView('settings')}
      />

      {/* Main Studio Viewport */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar Navigation */}
        <Sidebar
          currentView={currentView}
          onSelectView={(view) => setCurrentView(view)}
          products={products}
          selectedProduct={selectedProduct}
          onOpenCreateModal={() => setIsCreateModalOpen(true)}
          totalProductsCount={products.length}
          readyToPublishCount={publishReadyCount}
        />

        {/* Dynamic Viewport Content */}
        <main className="flex-1 flex overflow-hidden bg-[#FAF9F6]">
          {currentView === 'dashboard' && (
            <DashboardView
              products={products}
              hardware={hardware}
              onSelectProduct={(id) => {
                setSelectedProductId(id);
                setCurrentView('studio');
              }}
              onNavigate={(view) => setCurrentView(view)}
              onOpenCreateModal={() => setIsCreateModalOpen(true)}
            />
          )}

          {currentView === 'products' && (
            <ProductsView
              products={products}
              selectedProductId={selectedProductId}
              onSelectProduct={(id) => setSelectedProductId(id)}
              onNavigate={(view) => setCurrentView(view)}
              onOpenCreateModal={() => setIsCreateModalOpen(true)}
              loading={loadingProducts}
            />
          )}

          {currentView === 'media' && (
            selectedProduct ? (
              <MediaLibraryView
                product={selectedProduct}
                onRefreshProduct={() => loadSelectedProduct(selectedProduct.id)}
                onNavigate={(view) => setCurrentView(view)}
              />
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-xs text-[#64748B] space-y-3">
                <Package className="w-10 h-10 text-[#CBD5E1]" />
                <p className="font-bold text-sm text-[#172033]">Select a product to view its media library</p>
                <button onClick={() => setCurrentView('products')} className="btn-primary text-xs py-2 px-4">
                  Browse Catalog
                </button>
              </div>
            )
          )}

          {currentView === 'analysis' && (
            selectedProduct ? (
              <AiAnalysisView
                product={selectedProduct}
                onRefreshProduct={() => loadSelectedProduct(selectedProduct.id)}
                onNavigate={(view) => setCurrentView(view)}
              />
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-xs text-[#64748B] space-y-3">
                <Package className="w-10 h-10 text-[#CBD5E1]" />
                <p className="font-bold text-sm text-[#172033]">Select a product to view AI clip analyses</p>
                <button onClick={() => setCurrentView('products')} className="btn-primary text-xs py-2 px-4">
                  Browse Catalog
                </button>
              </div>
            )
          )}

          {currentView === 'studio' && (
            selectedProduct ? (
              <CreativeStudioView
                product={selectedProduct}
                onRefreshProduct={() => loadSelectedProduct(selectedProduct.id)}
                onNavigate={(view) => setCurrentView(view)}
              />
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-xs text-[#64748B] space-y-3">
                <Package className="w-10 h-10 text-[#CBD5E1]" />
                <p className="font-bold text-sm text-[#172033]">Select a product to launch Creative Studio</p>
                <button onClick={() => setCurrentView('products')} className="btn-primary text-xs py-2 px-4">
                  Browse Catalog
                </button>
              </div>
            )
          )}

          {currentView === 'generated' && (
            selectedProduct ? (
              <GeneratedContentView
                product={selectedProduct}
                onRefreshProduct={() => loadSelectedProduct(selectedProduct.id)}
                onNavigate={(view) => setCurrentView(view)}
              />
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-xs text-[#64748B] space-y-3">
                <Package className="w-10 h-10 text-[#CBD5E1]" />
                <p className="font-bold text-sm text-[#172033]">Select a product to view generated content</p>
                <button onClick={() => setCurrentView('products')} className="btn-primary text-xs py-2 px-4">
                  Browse Catalog
                </button>
              </div>
            )
          )}

          {currentView === 'qa' && (
            selectedProduct ? (
              <QaApprovalView
                product={selectedProduct}
                onRefreshProduct={() => loadSelectedProduct(selectedProduct.id)}
                onNavigate={(view) => setCurrentView(view)}
              />
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-xs text-[#64748B] space-y-3">
                <Package className="w-10 h-10 text-[#CBD5E1]" />
                <p className="font-bold text-sm text-[#172033]">Select a product to view QA results</p>
                <button onClick={() => setCurrentView('products')} className="btn-primary text-xs py-2 px-4">
                  Browse Catalog
                </button>
              </div>
            )
          )}

          {currentView === 'publish' && (
            <PublishReadyView
              products={products}
              selectedProduct={selectedProduct}
              onSelectProduct={(id) => setSelectedProductId(id)}
              onNavigate={(view) => setCurrentView(view)}
            />
          )}

          {currentView === 'settings' && (
            <SettingsView
              hardware={hardware}
              loadingHardware={loadingHardware}
            />
          )}
        </main>
      </div>

      {/* New Product Form Modal */}
      <ProductFormModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onProductCreated={handleProductCreated}
      />
    </div>
  );
};

export default App;

