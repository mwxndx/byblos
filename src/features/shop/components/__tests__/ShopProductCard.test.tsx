import { describe, it, expect, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ShopProductCard } from '../ShopProductCard';

type Product = Parameters<typeof ShopProductCard>[0]['product'];

vi.mock('@/features/shop/wishlist/useWishlist', () => ({
  useWishlist: () => ({
    addToWishlist: vi.fn(),
    removeFromWishlist: vi.fn(),
  }),
}));

vi.mock('@/features/shop/wishlist/wishlistStore', () => ({
  useIsProductWishlisted: () => false,
}));

describe('ShopProductCard', () => {
  const mockProduct: Product = {
    id: 'prod-123',
    name: 'Byblos Silk Shirt',
    price: 4500,
    description: '100% pure silk shirt with minimalist finish.',
    image_url: 'https://images.unsplash.com/photo-1',
    images: ['https://images.unsplash.com/photo-1', 'https://images.unsplash.com/photo-2'],
    seller_id: 'seller-456',
    created_at: new Date().toISOString(),
    seller: {
      id: 'seller-456',
      fullName: 'Alice Seller',
      shopName: 'Alice Atelier',
      theme: 'default',
      bannerUrl: '',
      email: 'alice@example.com',
      phone: '+254700000000',
      whatsappNumber: '+254700000000',
      createdAt: new Date().toISOString(),
    },
  } as unknown as Product;

  it('renders card with lift effect classes and increased content height', () => {
    const handleTap = vi.fn();
    render(<ShopProductCard product={mockProduct} onTap={handleTap} />);

    const card = screen.getByRole('button', { name: /Add Byblos Silk Shirt to bag/i });
    expect(card).toBeInTheDocument();
    expect(card).toHaveClass('product-card-item');
    expect(card).toHaveClass('hover:-translate-y-1.5');

    // Content container has increased height and padding
    const content = card.querySelector('.min-h-\\[96px\\]');
    expect(content).toBeInTheDocument();
  });

  it('renders enlarged image and description buttons with tactile styling and aria-labels', () => {
    const handleTap = vi.fn();
    render(<ShopProductCard product={mockProduct} onTap={handleTap} />);

    const imageBtn = screen.getByRole('button', { name: /View Byblos Silk Shirt images/i });
    const descBtn = screen.getByRole('button', { name: /View Byblos Silk Shirt description/i });

    expect(imageBtn).toBeInTheDocument();
    expect(descBtn).toBeInTheDocument();

    expect(imageBtn).toHaveClass('h-7');
    expect(imageBtn).toHaveClass('rounded-full');
    expect(descBtn).toHaveClass('h-7');
    expect(descBtn).toHaveClass('rounded-full');
  });

  it('opens description popover when description button is clicked without triggering card onTap and shows only description', () => {
    const handleTap = vi.fn();
    render(<ShopProductCard product={mockProduct} onTap={handleTap} />);

    const descBtn = screen.getByRole('button', { name: /View Byblos Silk Shirt description/i });
    fireEvent.click(descBtn);

    expect(handleTap).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: /Byblos Silk Shirt description/i })).toBeInTheDocument();
    expect(screen.getByText('100% pure silk shirt with minimalist finish.')).toBeInTheDocument();
    expect(screen.queryByText(/Byblos adds a 2% service charge/i)).not.toBeInTheDocument();
  });

  it('renders fallback in popover when product has no description and no 2% charge info', () => {
    const handleTap = vi.fn();
    render(<ShopProductCard product={{ ...mockProduct, description: '' }} onTap={handleTap} />);

    const descBtn = screen.getByRole('button', { name: /View Byblos Silk Shirt description/i });
    fireEvent.click(descBtn);

    expect(handleTap).not.toHaveBeenCalled();
    expect(screen.getByText('No description provided for this product.')).toBeInTheDocument();
    expect(screen.queryByText(/Byblos adds a 2% service charge/i)).not.toBeInTheDocument();
  });

  it('opens image viewer portaled to document.body with async decoding without triggering card onTap', () => {
    const handleTap = vi.fn();
    render(<ShopProductCard product={mockProduct} onTap={handleTap} />);

    const imageBtn = screen.getByRole('button', { name: /View Byblos Silk Shirt images/i });
    fireEvent.click(imageBtn);

    expect(handleTap).not.toHaveBeenCalled();
    const dialog = screen.getByRole('dialog', { name: /Byblos Silk Shirt images/i });
    expect(dialog).toBeInTheDocument();
    expect(dialog.parentElement).toBe(document.body);

    const viewerImg = screen.getByAltText(/Byblos Silk Shirt - image 1/i);
    expect(viewerImg).toHaveAttribute('decoding', 'async');
    expect(viewerImg).toHaveClass('object-contain', 'w-full', 'h-auto', 'max-h-[80vh]', 'max-h-[80dvh]');

    // Compact borderless dialog (no black border, no exit animation flash) with close button inside
    expect(dialog).not.toHaveClass('inset-0', 'w-fit');
    expect(dialog).toHaveClass('w-[92vw]', 'max-w-[92vw]', 'sm:max-w-xl', 'border-0', 'bg-transparent', 'p-0', 'animate-none');
    expect(dialog).not.toHaveClass('zoom-out-95');

    // Backdrop has no blur
    const overlay = document.body.querySelector('[class*="fixed inset-0"]');
    expect(overlay).not.toBeNull();
    expect(overlay?.className).toContain('backdrop-blur-none');

    const closeBtn = screen.getByRole('button', { name: /^Close$/i });
    expect(dialog.contains(closeBtn)).toBe(true);

    // Next image & close work without triggering card onTap
    fireEvent.click(screen.getByRole('button', { name: /Next image/i }));
    expect(screen.getByAltText(/Byblos Silk Shirt - image 2/i)).toBeInTheDocument();
    fireEvent.click(closeBtn);
    expect(screen.queryByRole('dialog', { name: /Byblos Silk Shirt images/i })).not.toBeInTheDocument();
    expect(handleTap).not.toHaveBeenCalled();

    // Clicking outside (overlay) also closes without triggering card onTap
    fireEvent.click(imageBtn);
    const reopenedOverlay = document.body.querySelector('[class*="fixed inset-0"]');
    expect(reopenedOverlay).not.toBeNull();
    fireEvent.click(reopenedOverlay!);
    expect(screen.queryByRole('dialog', { name: /Byblos Silk Shirt images/i })).not.toBeInTheDocument();
    expect(handleTap).not.toHaveBeenCalled();
  });

  it('renders product photo with object-contain to avoid image clipping from being rendered too big', () => {
    render(<ShopProductCard product={mockProduct} onTap={vi.fn()} />);

    const productImg = screen.getByAltText('Byblos Silk Shirt');
    expect(productImg).toBeInTheDocument();
    expect(productImg).toHaveClass('object-contain');
    expect(productImg).not.toHaveClass('object-cover');
  });

  it('renders product image when backend only returns imageUrl instead of image_url', () => {
    const productWithOnlyImageUrl = {
      ...mockProduct,
      image_url: undefined as unknown as string,
      imageUrl: 'https://images.unsplash.com/photo-camelcase-fallback',
    } as unknown as Product;

    render(<ShopProductCard product={productWithOnlyImageUrl} onTap={vi.fn()} />);

    const productImg = screen.getByAltText('Byblos Silk Shirt');
    expect(productImg).toBeInTheDocument();
    expect(productImg).toHaveAttribute('src', 'https://images.unsplash.com/photo-camelcase-fallback');
  });

  it('uses a crisp hairline border and subtle image slot without heavy drop shadows or inner image outline', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const { container } = render(<ShopProductCard product={mockProduct} onTap={vi.fn()} />);

    const card = container.querySelector('.product-card-item') as HTMLElement;
    expect(card).not.toBeNull();
    expect(card.className).toContain('border-black/[0.06]');
    expect(card.className).toContain('dark:border-white/[0.08]');
    expect(card.className).not.toContain('border-transparent');
    expect(card.className).not.toContain('shadow-[0_4px_16px');
    expect(card.style.borderColor).toBe('');

    const imgWrapper = screen.getByAltText('Byblos Silk Shirt').parentElement!;
    expect(imgWrapper.className).toContain('bg-black/[0.02]');
    expect(imgWrapper.className).toContain('dark:bg-white/[0.03]');

    const appCss = fs.readFileSync(path.join(process.cwd(), 'src/app.css'), 'utf8');
    expect(appCss).not.toContain('outline: 1px solid rgba(255, 255, 255, 0.1);');
    expect(appCss).not.toContain('outline-color: rgba(0, 0, 0, 0.08);');
  });
});
