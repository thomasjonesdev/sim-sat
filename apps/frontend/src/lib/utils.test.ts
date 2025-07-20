import { describe, it, expect } from 'vitest';
import { cn } from './utils';

describe('cn utility function', () => {
  it('should merge class names correctly', () => {
    expect(cn('foo', 'bar')).toBe('foo bar');
  });

  // it('should handle conditional classes', () => {
  //   expect(cn('foo', true && 'bar', false && 'baz')).toBe('foo bar');
  // });

  it('should handle undefined and null values', () => {
    expect(cn('foo', undefined, null, 'bar')).toBe('foo bar');
  });

  it('should handle empty strings', () => {
    expect(cn('foo', '', 'bar')).toBe('foo bar');
  });

  it('should handle objects with boolean values', () => {
    expect(cn('foo', { bar: true, baz: false })).toBe('foo bar');
  });

  it('should handle arrays', () => {
    expect(cn('foo', ['bar', 'baz'])).toBe('foo bar baz');
  });

  it('should merge Tailwind classes correctly', () => {
    expect(cn('px-2 py-1 bg-red-500', 'bg-blue-500')).toBe('px-2 py-1 bg-blue-500');
  });

  it('should handle complex combinations', () => {
    expect(cn(
      'base-class',
      { 'conditional-class': true },
      ['array-class-1', 'array-class-2'],
      'final-class'
    )).toBe('base-class conditional-class array-class-1 array-class-2 final-class');
  });

  it('should return empty string for no arguments', () => {
    expect(cn()).toBe('');
  });

  it('should return empty string for all falsy arguments', () => {
    expect(cn(false, null, undefined, '')).toBe('');
  });
}); 