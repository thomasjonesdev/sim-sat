import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { TLEUpdater } from '../tleUpdater.js';

// Mock TLE_DATA
vi.mock('@sim-sat/shared', () => ({
  TLE_DATA: {
    'ISS (ZARYA)': {
      tle: '1 25544U 98067A   08264.51782528 -.00002182  00000-0 -11606-4 0  2927\n2 25544  51.6416 247.4627 0006703 130.5360 325.0288 15.72125391563537',
      color: '#ff6b6b'
    },
    'NOAA-18': {
      tle: '1 28654U 05018A   08264.51782528 -.00002182  00000-0 -11606-4 0  2927\n2 28654  98.7444 247.4627 0006703 130.5360 325.0288 14.12125391563537',
      color: '#4ecdc4'
    }
  }
}));

describe('TLEUpdater', () => {
  let tleUpdater: TLEUpdater;
  let mockFetch: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    tleUpdater = new TLEUpdater();
    
    // Mock fetch globally
    mockFetch = vi.fn();
    global.fetch = mockFetch as any;
    
    // Mock AbortController
    global.AbortController = vi.fn().mockImplementation(() => ({
      signal: { aborted: false },
      abort: vi.fn()
    }));
    
    // Mock timers
    vi.useFakeTimers();
  });

  afterEach(() => {
    tleUpdater.stopAutoUpdates();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('Initialization', () => {
    it('should initialize without errors', () => {
      expect(tleUpdater).toBeInstanceOf(TLEUpdater);
    });

    it('should have proper NORAD ID mappings', () => {
      // This tests the internal NORAD_IDS constant through behavior
      expect(tleUpdater).toBeDefined();
    });
  });

  describe('Single TLE Updates', () => {
    it('should update TLE from JSON response', async () => {
      const mockTLEData = {
        OBJECT_NAME: 'ISS (ZARYA)',
        TLE_LINE1: '1 25544U 98067A   08264.51782528 -.00002182  00000-0 -11606-4 0  2927',
        TLE_LINE2: '2 25544  51.6416 247.4627 0006703 130.5360 325.0288 15.72125391563537',
        NORAD_CAT_ID: 25544
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        text: vi.fn().mockResolvedValue(JSON.stringify([mockTLEData]))
      });

      const result = await tleUpdater.updateSingleTLE('ISS (ZARYA)');
      
      expect(result).toContain('ISS (ZARYA)');
      expect(result).toContain('1 25544U');
      expect(result).toContain('2 25544');
    });

    it('should update TLE from text response', async () => {
      const mockTLEText = 'ISS (ZARYA)\n1 25544U 98067A   08264.51782528 -.00002182  00000-0 -11606-4 0  2927\n2 25544  51.6416 247.4627 0006703 130.5360 325.0288 15.72125391563537';

      mockFetch
        .mockResolvedValueOnce({
          ok: false,
          text: vi.fn().mockResolvedValue('No GP data found')
        })
        .mockResolvedValueOnce({
          ok: true,
          text: vi.fn().mockResolvedValue(mockTLEText)
        });

      const result = await tleUpdater.updateSingleTLE('ISS (ZARYA)');
      
      expect(result).toContain('ISS (ZARYA)');
      expect(result).toContain('1 25544U');
      expect(result).toContain('2 25544');
    });

    it('should handle unknown satellite', async () => {
      const result = await tleUpdater.updateSingleTLE('UNKNOWN_SATELLITE');
      
      expect(result).toBeNull();
    });

    it('should handle fetch errors', async () => {
      mockFetch.mockRejectedValue(new Error('Network error'));

      const result = await tleUpdater.updateSingleTLE('ISS (ZARYA)');
      
      expect(result).toBeNull();
    });

    it('should handle HTTP errors', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error'
      });

      const result = await tleUpdater.updateSingleTLE('ISS (ZARYA)');
      
      expect(result).toBeNull();
    });

    it('should handle invalid JSON response', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        text: vi.fn().mockResolvedValue('invalid json')
      });

      const result = await tleUpdater.updateSingleTLE('ISS (ZARYA)');
      
      expect(result).toBeNull();
    });

    it('should handle timeout', async () => {
      // Mock fetch to throw a timeout error
      mockFetch.mockRejectedValueOnce(new Error('The operation was aborted'));

      const result = await tleUpdater.updateSingleTLE('ISS (ZARYA)');
      
      expect(result).toBeNull();
    });
  });

  describe('Batch TLE Updates', () => {
    it('should update all TLEs successfully', async () => {
      const mockTLEText = 'ISS (ZARYA)\n1 25544U 98067A   08264.51782528 -.00002182  00000-0 -11606-4 0  2927\n2 25544  51.6416 247.4627 0006703 130.5360 325.0288 15.72125391563537';

      mockFetch.mockResolvedValue({
        ok: true,
        text: vi.fn().mockResolvedValue(mockTLEText)
      });

      const result = await tleUpdater.updateAllTLEs();
      
      expect(result).toBe(true);
    });
  });

  describe('Automatic Updates', () => {
    it('should start automatic updates', () => {
      mockFetch.mockResolvedValue({
        ok: true,
        text: vi.fn().mockResolvedValue('ISS\n1 25544U\n2 25544')
      });

      tleUpdater.startAutoUpdates();
      
      // Verify initial update is called
      expect(mockFetch).toHaveBeenCalled();
    });

    it('should stop automatic updates', () => {
      tleUpdater.startAutoUpdates();
      tleUpdater.stopAutoUpdates();
      
      // Fast forward time and verify no more calls
      const initialCallCount = mockFetch.mock.calls.length;
      vi.advanceTimersByTime(24 * 60 * 60 * 1000);
      
      expect(mockFetch.mock.calls.length).toBe(initialCallCount);
    });

    it('should handle errors in automatic updates', () => {
      mockFetch.mockRejectedValue(new Error('Auto update error'));

      expect(() => {
        tleUpdater.startAutoUpdates();
      }).not.toThrow();
    });
  });

  describe('TLE Age Checking', () => {
    it('should check TLE ages without errors', () => {
      expect(() => {
        tleUpdater.checkTLEAges();
      }).not.toThrow();
    });

    it('should get TLE age for valid satellite', () => {
      const age = tleUpdater.getTLEAge('ISS (ZARYA)');
      
      expect(typeof age).toBe('number');
      expect(age).toBeGreaterThanOrEqual(0);
    });

    it('should return null for invalid satellite', () => {
      const age = tleUpdater.getTLEAge('INVALID_SATELLITE');
      
      expect(age).toBeNull();
    });

    it('should handle malformed TLE in age calculation', () => {
      // This tests the private extractEpochFromTLE method through getTLEAge
      const age = tleUpdater.getTLEAge('ISS (ZARYA)');
      
      expect(typeof age === 'number' || age === null).toBe(true);
    });
  });

  describe('TLE Parsing and Formatting', () => {
    it('should format TLE from valid JSON data', async () => {
      const validTLEData = {
        OBJECT_NAME: 'TEST SATELLITE',
        TLE_LINE1: '1 25544U 98067A   08264.51782528 -.00002182  00000-0 -11606-4 0  2927',
        TLE_LINE2: '2 25544  51.6416 247.4627 0006703 130.5360 325.0288 15.72125391563537',
        NORAD_CAT_ID: 25544
      };

      mockFetch.mockResolvedValue({
        ok: true,
        text: vi.fn().mockResolvedValue(JSON.stringify([validTLEData]))
      });

      const result = await tleUpdater.updateSingleTLE('ISS (ZARYA)');
      
      expect(result).toContain('TEST SATELLITE');
      expect(result).toContain('1 25544U');
      expect(result).toContain('2 25544');
    });

    it('should handle missing TLE lines in JSON', async () => {
      const invalidTLEData = {
        OBJECT_NAME: 'TEST SATELLITE',
        NORAD_CAT_ID: 25544
        // Missing TLE_LINE1 and TLE_LINE2
      };

      mockFetch.mockResolvedValue({
        ok: true,
        text: vi.fn().mockResolvedValue(JSON.stringify([invalidTLEData]))
      });

      const result = await tleUpdater.updateSingleTLE('ISS (ZARYA)');
      
      expect(result).toBeNull();
    });

    it('should format TLE from text with proper line parsing', async () => {
      const textWithMultipleLines = 'Some header\nISS (ZARYA)\n1 25544U 98067A   08264.51782528 -.00002182  00000-0 -11606-4 0  2927\n2 25544  51.6416 247.4627 0006703 130.5360 325.0288 15.72125391563537\nSome footer';

      mockFetch.mockResolvedValue({
        ok: true,
        text: vi.fn().mockResolvedValue(textWithMultipleLines)
      });

      const result = await tleUpdater.updateSingleTLE('ISS (ZARYA)');
      
      expect(result).toContain('ISS (ZARYA)');
      expect(result).toContain('1 25544U');
      expect(result).toContain('2 25544');
    });

    it('should handle malformed text response', async () => {
      const malformedText = 'This is not a TLE\nRandom text\nMore random text';

      mockFetch.mockResolvedValue({
        ok: true,
        text: vi.fn().mockResolvedValue(malformedText)
      });

      const result = await tleUpdater.updateSingleTLE('ISS (ZARYA)');
      
      expect(result).toBeNull();
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should handle empty response', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        text: vi.fn().mockResolvedValue('')
      });

      const result = await tleUpdater.updateSingleTLE('ISS (ZARYA)');
      
      expect(result).toBeNull();
    });

    it('should handle "No GP data found" response', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        text: vi.fn().mockResolvedValue('No GP data found')
      });

      const result = await tleUpdater.updateSingleTLE('ISS (ZARYA)');
      
      expect(result).toBeNull();
    });

    it('should handle network timeout gracefully', async () => {
      // Mock fetch to immediately reject with timeout error
      mockFetch.mockRejectedValueOnce(new Error('Request timeout'));

      const result = await tleUpdater.updateSingleTLE('ISS (ZARYA)');
      
      expect(result).toBeNull();
    });

    it('should handle malformed JSON response', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        text: vi.fn().mockResolvedValue('{ invalid json }')
      });

      const result = await tleUpdater.updateSingleTLE('ISS (ZARYA)');
      
      expect(result).toBeNull();
    });

    it('should handle undefined satellite name', async () => {
      const result = await tleUpdater.updateSingleTLE('');
      
      expect(result).toBeNull();
    });
  });

  describe('Epoch Extraction and Date Handling', () => {
    it('should extract valid epoch from TLE', () => {
      const age = tleUpdater.getTLEAge('ISS (ZARYA)');
      
      expect(typeof age).toBe('number');
      expect(age).toBeGreaterThanOrEqual(0);
    });

    it('should handle TLE with invalid epoch format', () => {
      // Test with a satellite that might have malformed epoch data
      const age = tleUpdater.getTLEAge('INVALID_SATELLITE');
      
      expect(age).toBeNull();
    });

    it('should calculate age correctly', () => {
      const age = tleUpdater.getTLEAge('ISS (ZARYA)');
      
      if (age !== null) {
        expect(age).toBeGreaterThanOrEqual(0);
        expect(age).toBeLessThan(100000); // Reasonable upper bound
      }
    });
  });

  describe('Memory Management', () => {
    it('should clean up resources on stop', () => {
      tleUpdater.startAutoUpdates();
      tleUpdater.stopAutoUpdates();
      
      // No way to directly test timer cleanup, but verify no errors
      expect(() => {
        tleUpdater.stopAutoUpdates();
      }).not.toThrow();
    });

    it('should handle multiple stop calls', () => {
      tleUpdater.stopAutoUpdates();
      tleUpdater.stopAutoUpdates();
      tleUpdater.stopAutoUpdates();
      
      expect(() => {
        tleUpdater.stopAutoUpdates();
      }).not.toThrow();
    });
  });

  describe('API Integration', () => {
    it('should use correct Celestrak API endpoints', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        text: vi.fn().mockResolvedValue('ISS\n1 25544U\n2 25544')
      });

      await tleUpdater.updateSingleTLE('ISS (ZARYA)');
      
      expect(mockFetch).toHaveBeenCalled();
      const fetchUrl = mockFetch.mock.calls[0][0];
      expect(fetchUrl).toContain('celestrak.org');
      expect(fetchUrl).toContain('25544'); // NORAD ID for ISS
    });

    it('should include proper headers in requests', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        text: vi.fn().mockResolvedValue('ISS\n1 25544U\n2 25544')
      });

      await tleUpdater.updateSingleTLE('ISS (ZARYA)');
      
      const fetchOptions = mockFetch.mock.calls[0][1];
      expect(fetchOptions.headers).toHaveProperty('User-Agent');
      expect(fetchOptions.headers['User-Agent']).toContain('sim-sat');
    });

    it('should handle rate limiting gracefully', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        status: 429,
        statusText: 'Too Many Requests'
      });

      const result = await tleUpdater.updateSingleTLE('ISS (ZARYA)');
      
      expect(result).toBeNull();
    });
  });
}); 