import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import '../lib/i18n';
import { BottomNav } from '../app/BottomNav';
import { AmountText } from './AmountText';
import { Button } from './Button';
import { ProgressBar } from './ProgressBar';
import { RoundIconButton } from './RoundIconButton';
import { Sheet } from './Sheet';

describe('accessibility audit of shared components', () => {
  it('renders screen-reader-friendly amounts', () => {
    render(<AmountText paise={45050} />);
    expect(screen.getByLabelText('450 rupees 50 paise')).toBeInTheDocument();
  });

  it('enforces 56px primary button height and 48px round icon button with visible label', () => {
    render(
      <div>
        <Button variant="lime">Save</Button>
        <RoundIconButton icon={<span>E</span>} label="Edit" />
      </div>,
    );
    expect(screen.getByRole('button', { name: 'Save' }).className).toContain('min-h-[56px]');
    const editBtn = screen.getByRole('button', { name: 'Edit' });
    expect(editBtn.className).toContain('min-h-[48px]');
    expect(editBtn.className).toContain('min-w-[48px]');
  });

  it('exposes progressbar ARIA attributes', () => {
    render(<ProgressBar value={75} label="Monthly budget" />);
    const bar = screen.getByRole('progressbar', { name: 'Monthly budget' });
    expect(bar).toHaveAttribute('aria-valuenow', '75');
    expect(bar).toHaveAttribute('aria-valuemin', '0');
    expect(bar).toHaveAttribute('aria-valuemax', '100');
  });

  it('renders modal Sheet with accessible title and close button', () => {
    render(
      <Sheet open title="Test sheet" onClose={vi.fn()}>
        <p>Body</p>
      </Sheet>,
    );
    expect(screen.getByRole('dialog', { name: 'Test sheet' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
  });

  it('renders 4 labelled navigation items in BottomNav', () => {
    render(
      <MemoryRouter>
        <BottomNav />
      </MemoryRouter>,
    );
    const nav = screen.getByRole('navigation', { name: 'Primary' });
    expect(nav).toBeInTheDocument();
    expect(screen.getAllByRole('link')).toHaveLength(4);
  });
});
