import React from 'react';
import { render, screen } from '@testing-library/react';
import { vi, describe, it, expect } from 'vitest';
import { MetricRow } from '../MetricRow';

// Mock the Badge component
vi.mock('@/components/ui/badge', () => ({
  Badge: ({ children, variant, className }: { children: React.ReactNode; variant?: string; className?: string }) => 
    <span data-testid="badge" data-variant={variant} className={className}>{children}</span>
}));

describe('MetricRow', () => {
  it('renders label and value correctly', () => {
    render(<MetricRow label="TEST LABEL" value="test value" />);
    
    expect(screen.getByText('TEST LABEL')).toBeInTheDocument();
    expect(screen.getByText('test value')).toBeInTheDocument();
  });

  it('formats numeric values with locale string', () => {
    render(<MetricRow label="COUNT" value={1234567} />);
    
    expect(screen.getByText('1,234,567')).toBeInTheDocument();
  });

  it('displays value with unit when provided', () => {
    render(<MetricRow label="FREQUENCY" value={25.5} unit="Hz" />);
    
    expect(screen.getByText('25.5 Hz')).toBeInTheDocument();
  });

  it('handles string values correctly', () => {
    render(<MetricRow label="STATUS" value="Active" />);
    
    expect(screen.getByText('Active')).toBeInTheDocument();
  });

  it('applies correct default variant to badge', () => {
    render(<MetricRow label="TEST" value="value" />);
    
    const badge = screen.getByTestId('badge');
    expect(badge).toHaveAttribute('data-variant', 'outline');
  });

  it('applies custom variant to badge', () => {
    render(<MetricRow label="TEST" value="value" variant="destructive" />);
    
    const badge = screen.getByTestId('badge');
    expect(badge).toHaveAttribute('data-variant', 'destructive');
  });

  it('applies custom className to container', () => {
    render(<MetricRow label="TEST" value="value" className="custom-container" />);
    
    const container = screen.getByText('TEST').parentElement;
    expect(container).toHaveClass('custom-container');
  });

  it('applies custom labelClassName', () => {
    render(<MetricRow label="TEST" value="value" labelClassName="custom-label" />);
    
    const label = screen.getByText('TEST');
    expect(label).toHaveClass('custom-label');
  });

  it('applies custom valueClassName to badge', () => {
    render(<MetricRow label="TEST" value="value" valueClassName="custom-value" />);
    
    const badge = screen.getByTestId('badge');
    expect(badge).toHaveClass('custom-value');
  });

  it('handles zero values correctly', () => {
    render(<MetricRow label="ZERO" value={0} />);
    
    expect(screen.getByText('0')).toBeInTheDocument();
  });

  it('handles zero with unit correctly', () => {
    render(<MetricRow label="ZERO FREQ" value={0} unit="Hz" />);
    
    expect(screen.getByText('0 Hz')).toBeInTheDocument();
  });

  it('maintains correct styling classes', () => {
    render(<MetricRow label="TEST" value="value" />);
    
    const label = screen.getByText('TEST');
    expect(label).toHaveClass('text-muted-foreground', 'font-mono', 'text-xs', 'uppercase', 'tracking-wider');
    
    const badge = screen.getByTestId('badge');
    expect(badge).toHaveClass('border-border', 'text-foreground', 'font-mono');
  });
}); 