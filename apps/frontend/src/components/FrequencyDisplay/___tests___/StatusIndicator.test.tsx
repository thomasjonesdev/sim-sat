import React from 'react';
import { render, screen } from '@testing-library/react';
import { StatusIndicator } from '../StatusIndicator';

describe('StatusIndicator', () => {
  it('renders with default props', () => {
    render(<StatusIndicator />);
    
    const indicator = screen.getByLabelText('Status: active');
    expect(indicator).toBeInTheDocument();
    expect(indicator).toHaveClass('rounded-full', 'bg-primary', 'w-2', 'h-2', 'animate-pulse');
  });

  it('applies correct variant styles', () => {
    const { rerender } = render(<StatusIndicator variant="active" />);
    expect(screen.getByLabelText('Status: active')).toHaveClass('bg-primary');

    rerender(<StatusIndicator variant="inactive" />);
    expect(screen.getByLabelText('Status: inactive')).toHaveClass('bg-muted-foreground');

    rerender(<StatusIndicator variant="error" />);
    expect(screen.getByLabelText('Status: error')).toHaveClass('bg-destructive');

    rerender(<StatusIndicator variant="warning" />);
    expect(screen.getByLabelText('Status: warning')).toHaveClass('bg-yellow-500');
  });

  it('applies correct size styles', () => {
    const { rerender } = render(<StatusIndicator size="sm" />);
    expect(screen.getByLabelText('Status: active')).toHaveClass('w-1.5', 'h-1.5');

    rerender(<StatusIndicator size="md" />);
    expect(screen.getByLabelText('Status: active')).toHaveClass('w-2', 'h-2');

    rerender(<StatusIndicator size="lg" />);
    expect(screen.getByLabelText('Status: active')).toHaveClass('w-3', 'h-3');
  });

  it('handles animation prop correctly', () => {
    const { rerender } = render(<StatusIndicator animate={true} />);
    expect(screen.getByLabelText('Status: active')).toHaveClass('animate-pulse');

    rerender(<StatusIndicator animate={false} />);
    expect(screen.getByLabelText('Status: active')).not.toHaveClass('animate-pulse');
  });

  it('applies custom className', () => {
    render(<StatusIndicator className="custom-class" />);
    
    const indicator = screen.getByLabelText('Status: active');
    expect(indicator).toHaveClass('custom-class');
  });

  it('always has base rounded-full class', () => {
    render(<StatusIndicator variant="error" size="lg" animate={false} />);
    
    const indicator = screen.getByLabelText('Status: error');
    expect(indicator).toHaveClass('rounded-full');
  });

  it('combines all classes correctly', () => {
    render(
      <StatusIndicator 
        variant="warning" 
        size="lg" 
        animate={true} 
        className="custom-class" 
      />
    );
    
    const indicator = screen.getByLabelText('Status: warning');
    expect(indicator).toHaveClass(
      'rounded-full',
      'bg-yellow-500',
      'w-3',
      'h-3',
      'animate-pulse',
      'custom-class'
    );
  });

  it('provides accessible aria-label', () => {
    const { rerender } = render(<StatusIndicator variant="active" />);
    expect(screen.getByLabelText('Status: active')).toBeInTheDocument();

    rerender(<StatusIndicator variant="error" />);
    expect(screen.getByLabelText('Status: error')).toBeInTheDocument();

    rerender(<StatusIndicator variant="warning" />);
    expect(screen.getByLabelText('Status: warning')).toBeInTheDocument();

    rerender(<StatusIndicator variant="inactive" />);
    expect(screen.getByLabelText('Status: inactive')).toBeInTheDocument();
  });
}); 