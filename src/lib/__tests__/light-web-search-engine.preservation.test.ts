/**
 * Preservation Property Tests - Web Search (SearXNG Implementation)
 * 
 * **Property 2: Preservation - Valid HTTP 200 Response Behavior Unchanged**
 * 
 * This test suite validates that for all inputs where the bug condition does NOT hold
 * (successful HTTP 200 responses with valid data), the fixed functions produce the same 
 * results as the original function.
 * 
 * **CRITICAL: These tests MUST PASS on UNFIXED code**
 * 
 * This establishes the baseline behavior that must be preserved after implementing the fix.
 * 
 * **Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5**
 * 
 * **Testing Approach:**
 * - Observation-first methodology: Run tests on UNFIXED code to capture baseline behavior
 * - Property-based testing: Generate many test cases across the input domain
 * - Focus on non-buggy inputs: HTTP 200 responses with valid JSON structures
 */

import { LightWebSearchEngine, SearchResult } from '../light-web-search-engine';

describe('Preservation Property Tests - Web Search', () => {
  let engine: LightWebSearchEngine;
  let originalFetch: typeof global.fetch;

  beforeEach(() => {
    engine = new LightWebSearchEngine();
    originalFetch = global.fetch;
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  describe('Property: SearXNG HTTP 200 Result Parsing (Requirement 3.1)', () => {
    it('should parse valid SearXNG response with results array correctly', async () => {
      // Mock successful HTTP 200 response with valid SearXNG format
      const mockResponse = {
        results: [
          {
            title: 'Machine Learning Overview',
            content: 'Machine learning is a subset of artificial intelligence that enables computers to learn from data.',
            url: 'https://en.wikipedia.org/wiki/Machine_learning',
            engine: 'wikipedia',
            score: 0.95,
          },
          {
            title: 'Deep Learning Fundamentals',
            content: 'Deep learning is based on artificial neural networks with multiple layers.',
            url: 'https://example.com/deep-learning',
            engine: 'google',
            score: 0.88,
          },
          {
            title: 'Neural Networks',
            content: 'Neural networks are computing systems inspired by biological neural networks.',
            url: 'https://stackoverflow.com/questions/neural-networks',
            engine: 'stackoverflow',
            score: 0.82,
          },
        ],
      };

      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => mockResponse,
      } as Response);

      const results = await (engine as any).searchSearXNG('machine learning');

      // Verify baseline preservation requirements
      expect(results).toBeInstanceOf(Array);
      expect(results.length).toBeGreaterThan(0);
      
      // Requirement 3.1: Title field parsed correctly
      expect(results[0]).toHaveProperty('title');
      expect(typeof results[0].title).toBe('string');
      expect(results[0].title).toBe('Machine Learning Overview');

      // Requirement 3.1: Snippet field parsed from content
      expect(results[0]).toHaveProperty('snippet');
      expect(typeof results[0].snippet).toBe('string');
      expect(results[0].snippet).toContain('Machine learning');

      // Requirement 3.1: URL field parsed as link
      expect(results[0]).toHaveProperty('link');
      expect(typeof results[0].link).toBe('string');
      expect(results[0].link).toBe('https://en.wikipedia.org/wiki/Machine_learning');

      // Requirement 3.1: Engine field parsed as source
      expect(results[0]).toHaveProperty('source');
      expect(typeof results[0].source).toBe('string');

      // Requirement 3.1: Domain extracted from URL
      expect(results[0]).toHaveProperty('domain');
      expect(results[0].domain).toBe('en.wikipedia.org');

      // Requirement 3.1: Relevance score preserved
      expect(results[0]).toHaveProperty('relevanceScore');
      expect(typeof results[0].relevanceScore).toBe('number');
    });

    it('should handle SearXNG responses with missing optional fields gracefully', async () => {
      const mockResponse = {
        results: [
          {
            title: 'Test Result',
            url: 'https://example.com/test',
            // content and engine are missing
          },
        ],
      };

      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => mockResponse,
      } as Response);

      const results = await (engine as any).searchSearXNG('test query');

      expect(results).toBeInstanceOf(Array);
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].title).toBe('Test Result');
      expect(results[0].snippet).toBeTruthy(); // Should have fallback
      expect(results[0].source).toBeTruthy(); // Should have fallback
    });

    it('should extract domain correctly from various URL formats', async () => {
      const mockResponse = {
        results: [
          { title: 'Test 1', url: 'https://www.example.com/path', content: 'Content 1' },
          { title: 'Test 2', url: 'http://subdomain.example.org/page', content: 'Content 2' },
          { title: 'Test 3', url: 'https://example.net', content: 'Content 3' },
        ],
      };

      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => mockResponse,
      } as Response);

      const results = await (engine as any).searchSearXNG('test');

      // Requirement 3.5: extractDomain preserves hostname extraction
      expect(results[0].domain).toBe('example.com'); // www. should be removed
      expect(results[1].domain).toBe('subdomain.example.org');
      expect(results[2].domain).toBe('example.net');
    });

    it('should process multiple results maintaining order', async () => {
      const mockResponse = {
        results: Array.from({ length: 15 }, (_, i) => ({
          title: `Result ${i + 1}`,
          url: `https://example.com/${i + 1}`,
          content: `Content for result ${i + 1}`,
          engine: 'searx',
          score: 0.9 - i * 0.05,
        })),
      };

      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => mockResponse,
      } as Response);

      const results = await (engine as any).searchSearXNG('test');

      // Should limit to 10 results as per implementation
      expect(results.length).toBeLessThanOrEqual(10);
      
      // Order should be preserved from API response
      results.forEach((result: SearchResult, index: number) => {
        expect(result.title).toBe(`Result ${index + 1}`);
      });
    });
  });

  describe('Property: Wikipedia 4-Element Array Parsing (Requirement 3.2)', () => {
    it('should parse valid Wikipedia [query, titles[], descriptions[], urls[]] format', async () => {
      const mockWikipediaResponse = [
        'artificial intelligence',
        [
          'Artificial intelligence',
          'AI alignment',
          'History of artificial intelligence',
        ],
        [
          'Intelligence demonstrated by machines',
          'Machine learning research field',
          'Aspect of history',
        ],
        [
          'https://en.wikipedia.org/wiki/Artificial_intelligence',
          'https://en.wikipedia.org/wiki/AI_alignment',
          'https://en.wikipedia.org/wiki/History_of_artificial_intelligence',
        ],
      ];

      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => mockWikipediaResponse,
      } as Response);

      const results = await (engine as any).searchWikipedia('artificial intelligence');

      // Requirement 3.2: 4-element array parsed correctly
      expect(results).toBeInstanceOf(Array);
      expect(results.length).toBe(3); // Should match titles array length

      // Verify title extraction from data[1]
      expect(results[0].title).toBe('Artificial intelligence');
      expect(results[1].title).toBe('AI alignment');
      expect(results[2].title).toBe('History of artificial intelligence');

      // Verify snippet extraction from data[2]
      expect(results[0].snippet).toBe('Intelligence demonstrated by machines');
      expect(results[1].snippet).toBe('Machine learning research field');
      expect(results[2].snippet).toBe('Aspect of history');

      // Verify URL extraction from data[3]
      expect(results[0].link).toBe('https://en.wikipedia.org/wiki/Artificial_intelligence');
      expect(results[1].link).toBe('https://en.wikipedia.org/wiki/AI_alignment');
      expect(results[2].link).toBe('https://en.wikipedia.org/wiki/History_of_artificial_intelligence');

      // Verify Wikipedia-specific metadata
      results.forEach((result: SearchResult) => {
        expect(result.source).toBe('Wikipedia');
        expect(result.domain).toBe('wikipedia.org');
        expect(result.relevanceScore).toBe(0.95); // High trust score
      });
    });

    it('should handle Wikipedia arrays with mismatched lengths gracefully', async () => {
      const mockWikipediaResponse = [
        'test query',
        ['Title 1', 'Title 2', 'Title 3'],
        ['Description 1', 'Description 2'], // Shorter than titles
        ['https://example.com/1', 'https://example.com/2', 'https://example.com/3', 'https://example.com/4'], // Longer than titles
      ];

      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => mockWikipediaResponse,
      } as Response);

      const results = await (engine as any).searchWikipedia('test query');

      // Should use Math.min of array lengths (2 in this case)
      expect(results.length).toBe(2);
      expect(results[0].title).toBe('Title 1');
      expect(results[1].title).toBe('Title 2');
    });

    it('should handle empty Wikipedia response arrays', async () => {
      const mockWikipediaResponse = [
        'obscure query',
        [], // No titles
        [], // No descriptions
        [], // No URLs
      ];

      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => mockWikipediaResponse,
      } as Response);

      const results = await (engine as any).searchWikipedia('obscure query');

      expect(results).toBeInstanceOf(Array);
      expect(results.length).toBe(0);
    });
  });

  describe('Property: combineAndRankResults Relevance-Based Ranking (Requirement 3.3)', () => {
    it('should deduplicate results by URL correctly', () => {
      const searxngResults: SearchResult[] = [
        {
          title: 'Machine Learning (SearXNG)',
          snippet: 'From SearXNG',
          link: 'https://en.wikipedia.org/wiki/Machine_learning',
          source: 'SearXNG',
          relevanceScore: 0.85,
          domain: 'en.wikipedia.org',
        },
        {
          title: 'Deep Learning',
          snippet: 'Deep learning content',
          link: 'https://example.com/deep-learning',
          source: 'SearXNG',
          relevanceScore: 0.80,
          domain: 'example.com',
        },
      ];

      const wikiResults: SearchResult[] = [
        {
          title: 'Machine Learning (Wikipedia)',
          snippet: 'From Wikipedia',
          link: 'https://en.wikipedia.org/wiki/Machine_learning', // Duplicate URL
          source: 'Wikipedia',
          relevanceScore: 0.95,
          domain: 'wikipedia.org',
        },
        {
          title: 'Neural Networks',
          snippet: 'Neural networks content',
          link: 'https://en.wikipedia.org/wiki/Neural_networks',
          source: 'Wikipedia',
          relevanceScore: 0.95,
          domain: 'wikipedia.org',
        },
      ];

      const combined = (engine as any).combineAndRankResults(searxngResults, wikiResults);

      // Should have 3 unique results (duplicate removed)
      expect(combined.length).toBe(3);
      
      // Verify unique URLs
      const urls = combined.map((r: SearchResult) => r.link);
      const uniqueUrls = new Set(urls);
      expect(uniqueUrls.size).toBe(3);
    });

    it('should boost Wikipedia and trusted domains correctly', () => {
      const results: SearchResult[] = [
        {
          title: 'Wikipedia Article',
          snippet: 'Content from Wikipedia',
          link: 'https://en.wikipedia.org/wiki/Test',
          source: 'Wikipedia',
          relevanceScore: 0.70, // Start with lower score
          domain: 'en.wikipedia.org',
        },
        {
          title: 'Stack Overflow Answer',
          snippet: 'Content from Stack Overflow',
          link: 'https://stackoverflow.com/questions/test',
          source: 'SearXNG',
          relevanceScore: 0.70, // Same starting score
          domain: 'stackoverflow.com',
        },
        {
          title: 'Unknown Domain',
          snippet: 'Content from unknown domain',
          link: 'https://unknown-site.com/test',
          source: 'SearXNG',
          relevanceScore: 0.70, // Same starting score
          domain: 'unknown-site.com',
        },
      ];

      const combined = (engine as any).combineAndRankResults(results, []);

      // Wikipedia should get boosted (0.15 for wikipedia + 0.2 for trusted domain)
      const wikiResult = combined.find((r: SearchResult) => r.domain === 'en.wikipedia.org');
      expect(wikiResult!.relevanceScore).toBeGreaterThan(0.70);

      // Stack Overflow should get trusted domain boost (0.2)
      const soResult = combined.find((r: SearchResult) => r.domain === 'stackoverflow.com');
      expect(soResult!.relevanceScore).toBeGreaterThan(0.70);
      expect(soResult!.relevanceScore).toBeLessThan(wikiResult!.relevanceScore);

      // Unknown domain should remain at base score
      const unknownResult = combined.find((r: SearchResult) => r.domain === 'unknown-site.com');
      expect(unknownResult!.relevanceScore).toBeLessThan(soResult!.relevanceScore);
    });

    it('should sort results by relevance score descending', () => {
      const results: SearchResult[] = [
        {
          title: 'Medium Result',
          snippet: 'Medium relevance',
          link: 'https://example.com/2',
          source: 'SearXNG',
          relevanceScore: 0.75,
          domain: 'example.com',
        },
        {
          title: 'High Result',
          snippet: 'High relevance',
          link: 'https://example.com/1',
          source: 'SearXNG',
          relevanceScore: 0.90,
          domain: 'example.com',
        },
        {
          title: 'Low Result',
          snippet: 'Low relevance',
          link: 'https://example.com/3',
          source: 'SearXNG',
          relevanceScore: 0.60,
          domain: 'example.com',
        },
      ];

      const combined = (engine as any).combineAndRankResults(results, []);

      // Verify descending order by relevance score
      for (let i = 1; i < combined.length; i++) {
        expect(combined[i - 1].relevanceScore).toBeGreaterThanOrEqual(combined[i].relevanceScore);
      }

      // First result should be highest score
      expect(combined[0].title).toBe('High Result');
      expect(combined[2].title).toBe('Low Result');
    });

    it('should boost results with long snippets (>200 chars)', () => {
      const longSnippet = 'A'.repeat(250); // 250 characters
      const shortSnippet = 'Short snippet';

      const results: SearchResult[] = [
        {
          title: 'Short Snippet Result',
          snippet: shortSnippet,
          link: 'https://example.com/1',
          source: 'SearXNG',
          relevanceScore: 0.70,
          domain: 'example.com',
        },
        {
          title: 'Long Snippet Result',
          snippet: longSnippet,
          link: 'https://example.com/2',
          source: 'SearXNG',
          relevanceScore: 0.70, // Same starting score
          domain: 'example.com',
        },
      ];

      const combined = (engine as any).combineAndRankResults(results, []);

      // Long snippet should get boosted
      const longResult = combined.find((r: SearchResult) => r.title === 'Long Snippet Result');
      const shortResult = combined.find((r: SearchResult) => r.title === 'Short Snippet Result');
      
      expect(longResult!.relevanceScore).toBeGreaterThan(shortResult!.relevanceScore);
    });

    it('should limit results to MAX_RESULTS (10)', () => {
      const results: SearchResult[] = Array.from({ length: 20 }, (_, i) => ({
        title: `Result ${i + 1}`,
        snippet: `Snippet ${i + 1}`,
        link: `https://example.com/${i + 1}`,
        source: 'SearXNG',
        relevanceScore: 0.9 - i * 0.01,
        domain: 'example.com',
      }));

      const combined = (engine as any).combineAndRankResults(results, []);

      expect(combined.length).toBe(10); // MAX_RESULTS
    });
  });

  describe('Property: extractDomain Hostname Extraction (Requirement 3.5)', () => {
    it('should extract domain from various URL formats', () => {
      const testCases = [
        { url: 'https://www.example.com/path/to/page', expected: 'example.com' },
        { url: 'http://subdomain.example.org/page?query=test', expected: 'subdomain.example.org' },
        { url: 'https://example.net', expected: 'example.net' },
        { url: 'https://www.wikipedia.org/wiki/Article', expected: 'wikipedia.org' },
        { url: 'http://github.com/user/repo', expected: 'github.com' },
      ];

      testCases.forEach(({ url, expected }) => {
        const domain = (engine as any).extractDomain(url);
        expect(domain).toBe(expected);
      });
    });

    it('should handle invalid URLs gracefully', () => {
      const testCases = [
        { url: '', expected: 'unknown' },
        { url: 'not-a-url', expected: 'unknown' },
        { url: 'ftp://old-protocol.com', expected: 'old-protocol.com' }, // FTP protocol is valid URL
        { url: null, expected: 'unknown' },
        { url: undefined, expected: 'unknown' },
      ];

      testCases.forEach(({ url, expected }) => {
        const domain = (engine as any).extractDomain(url as any);
        expect(domain).toBe(expected);
      });
    });
  });

  describe('Property: createMainAnswer Formatting (Requirement 3.4)', () => {
    it('should format direct answer for "what is" questions', () => {
      const results: SearchResult[] = [
        {
          title: 'Machine Learning',
          snippet: 'Machine learning is a subset of artificial intelligence that enables systems to learn from data.',
          link: 'https://en.wikipedia.org/wiki/Machine_learning',
          source: 'Wikipedia',
          relevanceScore: 0.95,
          domain: 'wikipedia.org',
        },
      ];

      const synthesized = {
        summary: 'Machine learning enables systems to learn from data automatically.',
        confidence: 0.92,
        keyPoints: [],
      };

      const answer = (engine as any).createMainAnswer('what is machine learning', results, synthesized);

      // Should include top result snippet
      expect(answer).toContain('Machine learning');
      
      // Should include source attribution
      expect(answer).toContain('Source:');
      expect(answer).toContain('Wikipedia');
    });

    it('should format conversational answer for general questions', () => {
      const results: SearchResult[] = [
        {
          title: 'ML Tutorial',
          snippet: 'Learn machine learning basics',
          link: 'https://example.com/ml',
          source: 'SearXNG',
          relevanceScore: 0.85,
          domain: 'example.com',
        },
        {
          title: 'Deep Learning Guide',
          snippet: 'Deep learning fundamentals',
          link: 'https://example.com/dl',
          source: 'SearXNG',
          relevanceScore: 0.80,
          domain: 'example.com',
        },
      ];

      const synthesized = {
        summary: 'Machine learning and deep learning are key AI technologies.',
        confidence: 0.88,
        keyPoints: [
          'Machine learning enables systems to learn from data',
          'Deep learning uses neural networks',
          'Both are subsets of artificial intelligence',
        ],
      };

      const answer = (engine as any).createMainAnswer('tell me about machine learning', results, synthesized);

      // Should include source count
      expect(answer).toContain('2 sources');
      
      // Should include synthesized summary
      expect(answer).toContain(synthesized.summary);
      
      // Should include key points
      expect(answer).toContain('Key points:');
      expect(answer).toContain('1.');
      expect(answer).toContain('2.');
      
      // Should include primary source
      expect(answer).toContain('Primary source:');
    });

    it('should handle empty results gracefully', () => {
      const results: SearchResult[] = [];
      const synthesized = {
        summary: 'No information found.',
        confidence: 0,
        keyPoints: [],
      };

      const answer = (engine as any).createMainAnswer('obscure query', results, synthesized);

      expect(typeof answer).toBe('string');
      expect(answer.length).toBeGreaterThan(0);
      expect(answer).toContain("couldn't find");
    });
  });

  describe('Property: synthesizeInformation Key Point Extraction', () => {
    it('should extract key points from result snippets', () => {
      const results: SearchResult[] = [
        {
          title: 'Article 1',
          snippet: 'Machine learning was invented in 1959. It enables computers to learn without being explicitly programmed. The field has grown significantly.',
          link: 'https://example.com/1',
          source: 'SearXNG',
          relevanceScore: 0.90,
          domain: 'example.com',
        },
        {
          title: 'Article 2',
          snippet: 'Deep learning uses neural networks with multiple layers. Applications include computer vision and natural language processing. Performance has improved dramatically in recent years.',
          link: 'https://example.com/2',
          source: 'SearXNG',
          relevanceScore: 0.85,
          domain: 'example.com',
        },
      ];

      const synthesized = (engine as any).synthesizeInformation(results, 'machine learning');

      expect(synthesized).toHaveProperty('keyPoints');
      expect(Array.isArray(synthesized.keyPoints)).toBe(true);
      expect(synthesized.keyPoints.length).toBeGreaterThan(0);
      expect(synthesized.keyPoints.length).toBeLessThanOrEqual(5); // Max 5 key points

      expect(synthesized).toHaveProperty('summary');
      expect(typeof synthesized.summary).toBe('string');
      expect(synthesized.summary.length).toBeGreaterThan(0);

      expect(synthesized).toHaveProperty('confidence');
      expect(typeof synthesized.confidence).toBe('number');
      expect(synthesized.confidence).toBeGreaterThanOrEqual(0);
      expect(synthesized.confidence).toBeLessThanOrEqual(1);
    });

    it('should handle empty results array', () => {
      const results: SearchResult[] = [];

      const synthesized = (engine as any).synthesizeInformation(results, 'test query');

      expect(synthesized.keyPoints).toEqual([]);
      expect(synthesized.summary).toBe('No information found.');
      expect(synthesized.confidence).toBe(0);
    });

    it('should calculate confidence based on result quality', () => {
      const highQualityResults: SearchResult[] = Array.from({ length: 10 }, (_, i) => ({
        title: `Quality Result ${i + 1}`,
        snippet: 'High quality content with detailed information and multiple relevant facts.',
        link: `https://example.com/${i + 1}`,
        source: 'SearXNG',
        relevanceScore: 0.9,
        domain: 'example.com',
      }));

      const lowQualityResults: SearchResult[] = [
        {
          title: 'Low Quality Result',
          snippet: 'Short',
          link: 'https://example.com/1',
          source: 'SearXNG',
          relevanceScore: 0.5,
          domain: 'example.com',
        },
      ];

      const highConfidence = (engine as any).synthesizeInformation(highQualityResults, 'test');
      const lowConfidence = (engine as any).synthesizeInformation(lowQualityResults, 'test');

      expect(highConfidence.confidence).toBeGreaterThan(lowConfidence.confidence);
    });
  });
});
