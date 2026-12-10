/**
 * Light Web Search Engine
 * Enhanced internet information retrieval
 * Features: Multi-source, smart synthesis, verification, deep search
 */

export interface SearchResult {
  title: string;
  snippet: string;
  link: string;
  source: string;
  relevanceScore: number;
  publishedDate?: string;
  domain: string;
}

export interface EnhancedSearchResponse {
  query: string;
  mainAnswer: string;
  sources: SearchResult[];
  relatedQuestions: string[];
  synthesizedInfo: {
    keyPoints: string[];
    summary: string;
    confidence: number;
  };
  followUpSuggestions: string[];
}

export class LightWebSearchEngine {
  private readonly MAX_RESULTS = 10;
  private readonly TRUSTED_DOMAINS = [
    'wikipedia.org',
    'britannica.com',
    'nhs.uk',
    'mayoclinic.org',
    'stackoverflow.com',
    'github.com',
    'mozilla.org',
    'w3schools.com',
    'medium.com',
    'reddit.com',
  ];

  /**
   * Enhanced multi-source search
   * Searches DuckDuckGo, Wikipedia, and other sources
   */
  async enhancedSearch(query: string): Promise<EnhancedSearchResponse> {
    console.log('[WebSearch] Enhanced search for:', query);

    try {
      // Parallel searches from multiple sources
      const [duckResults, wikiResults] = await Promise.all([
        this.searchSearXNG(query),
        this.searchWikipedia(query),
      ]);

      // Combine and rank results
      const allResults = this.combineAndRankResults(duckResults, wikiResults);

      // Synthesize information from multiple sources
      const synthesized = this.synthesizeInformation(allResults, query);

      // Generate related questions
      const relatedQuestions = this.generateRelatedQuestions(query, allResults);

      // Create main answer from top results
      const mainAnswer = this.createMainAnswer(query, allResults, synthesized);

      // Generate follow-up suggestions
      const followUpSuggestions = this.generateFollowUpSuggestions(query, allResults);

      return {
        query,
        mainAnswer,
        sources: (allResults ?? []).slice(0, 5), // Top 5 sources
        relatedQuestions,
        synthesizedInfo: synthesized,
        followUpSuggestions,
      };
    } catch (error) {
      console.error('[WebSearch] Enhanced search error:', error);
      
      // Fallback to basic search
      const basicResults = await this.searchSearXNG(query);
      return this.createFallbackResponse(query, basicResults);
    }
  }

  /**
   * Search DuckDuckGo (free, no API key)
  /**
   * Search SearXNG (100% free, no API key required)
   * Uses public SearXNG instance for web search
   */
  private async searchSearXNG(query: string): Promise<SearchResult[]> {
    console.log('[WebSearch] 🔍 Starting SearXNG search for:', query);
    
    try {
      // Public SearXNG instances (fallback chain)
      const instances = [
        'https://searx.be',
        'https://search.sapti.me',
        'https://searx.tiekoetter.com'
      ];

      let lastError: any = null;

      // Try each instance until one works
      for (const instance of instances) {
        try {
          const url = `${instance}/search?q=${encodeURIComponent(query)}&format=json&categories=general`;
          console.log('[WebSearch] 🔍 Trying SearXNG instance:', instance);
          console.log('[WebSearch] 🔍 Fetching URL:', url);
          
          const response = await fetch(url, {
            headers: {
              'User-Agent': 'Light-Native-Assistant/1.0',
            },
            // Shorter timeout for public instances
            signal: AbortSignal.timeout(10000), // 10 second timeout
          });

          console.log('[WebSearch] 🔍 Response status:', response.status, response.statusText);

          if (!response.ok) {
            console.warn('[WebSearch] ⚠️  SearXNG instance returned error:', response.status);
            lastError = new Error(`HTTP ${response.status}: ${response.statusText}`);
            continue; // Try next instance
          }

          // JSON parsing
          let data: any;
          try {
            data = await response.json();
          } catch (parseError: any) {
            console.warn('[WebSearch] ⚠️  JSON parse failed for instance:', instance);
            lastError = parseError;
            continue; // Try next instance
          }

          // Validate response structure
          if (!data?.results || !Array.isArray(data.results)) {
            console.warn('[WebSearch] ⚠️  Invalid response structure from:', instance);
            lastError = new Error('Invalid response structure');
            continue; // Try next instance
          }

          console.log('[WebSearch] ✅ SearXNG response received from:', instance);
          console.log('[WebSearch]    - Results count:', data.results.length);

          const results: SearchResult[] = [];

          // Extract results with safe property access
          for (const item of (data.results ?? []).slice(0, 10)) {
            if (!item?.url || !item?.title) {
              continue; // Skip invalid results
            }

            results.push({
              title: item.title ?? 'Untitled',
              snippet: item.content ?? item.title ?? '',
              link: item.url,
              source: item.engine ?? 'SearXNG',
              relevanceScore: item.score ?? 0.5,
              domain: this.extractDomain(item.url),
            });
          }

          console.log('[WebSearch] ✅ SearXNG extraction complete:');
          console.log('[WebSearch]    - Total results:', results.length);
          if (results.length > 0) {
            console.log('[WebSearch]    - First result source:', results[0]?.source ?? 'Unknown');
            console.log('[WebSearch]    - First result snippet:', (results[0]?.snippet ?? '').substring(0, 100));
          }

          return results;

        } catch (instanceError: any) {
          console.warn('[WebSearch] ⚠️  Error with instance:', instance, instanceError?.message ?? String(instanceError));
          lastError = instanceError;
          continue; // Try next instance
        }
      }

      // All instances failed
      console.error('[WebSearch] ==========================================');
      console.error('[WebSearch] ALL SEARXNG INSTANCES FAILED:');
      console.error('[WebSearch] Query:', query);
      console.error('[WebSearch] Last error:', lastError?.message ?? String(lastError));
      console.error('[WebSearch] ==========================================');
      return []; // Return empty array, don't throw

    } catch (error: any) {
      console.error('[WebSearch] ==========================================');
      console.error('[WebSearch] SEARXNG SEARCH ERROR:');
      console.error('[WebSearch] Query:', query);
      console.error('[WebSearch] Error message:', error?.message ?? String(error));
      console.error('[WebSearch] Error stack:', error?.stack ?? 'No stack trace');
      console.error('[WebSearch] ==========================================');
      return []; // Always return valid array, never throw
    }
  }
  }

  /**
   * Search Wikipedia
   */
  private async searchWikipedia(query: string): Promise<SearchResult[]> {
    console.log('[WebSearch] ?? Starting Wikipedia search for:', query);
    
    try {
      // Wikipedia API - opensearch
      const url = `https://en.wikipedia.org/w/api.php?action=opensearch&format=json&search=${encodeURIComponent(query)}&limit=5`;
      const response = await fetch(url);

      // Task 5.1: HTTP error logging with visual separators
      if (!response.ok) {
        console.error('[WebSearch] ==========================================');
        console.error('[WebSearch] WIKIPEDIA API HTTP ERROR:');
        console.error('[WebSearch] Query:', query);
        console.error('[WebSearch] HTTP Status:', response.status);
        console.error('[WebSearch] HTTP Status Text:', response.statusText);
        console.error('[WebSearch] ==========================================');
        return []; // Return empty array on HTTP errors
      }

      // Task 5.2: Wrap JSON parsing in try-catch with error logging
      let data: any;
      try {
        data = await response.json();
      } catch (parseError: any) {
        console.error('[WebSearch] ==========================================');
        console.error('[WebSearch] WIKIPEDIA JSON PARSE ERROR:');
        console.error('[WebSearch] Query:', query);
        console.error('[WebSearch] Error:', parseError?.message ?? String(parseError));
        console.error('[WebSearch] ==========================================');
        return []; // Return empty array on parse failure
      }

      const results: SearchResult[] = [];

      // Task 5.3: Validate data is array with length 4, validate data[1], data[2], data[3] are arrays
      if (Array.isArray(data) && data.length === 4 && 
          Array.isArray(data[1]) && Array.isArray(data[2]) && Array.isArray(data[3])) {
        
        const titles = data[1] ?? [];
        const descriptions = data[2] ?? [];
        const urls = data[3] ?? [];

        // Task 5.4: Log titles count, descriptions count, URLs count
        console.log('[WebSearch] ? Wikipedia response received:');
        console.log('[WebSearch]    - Titles count:', titles.length);
        console.log('[WebSearch]    - Descriptions count:', descriptions.length);
        console.log('[WebSearch]    - URLs count:', urls.length);

        // Task 5.5: Use Math.min for array bounds, add safe property access for array elements
        const minLength = Math.min(titles.length, descriptions.length, urls.length);
        for (let i = 0; i < minLength; i++) {
          results.push({
            title: titles[i] ?? 'Untitled',
            snippet: descriptions[i] ?? '',
            link: urls[i] ?? '',
            source: 'Wikipedia',
            relevanceScore: 0.95, // Wikipedia is highly trusted
            domain: 'wikipedia.org',
          });
        }
      } else {
        console.warn('[WebSearch] ?? Wikipedia response format unexpected');
        console.warn('[WebSearch]    - Is array:', Array.isArray(data));
        console.warn('[WebSearch]    - Length:', data?.length ?? 0);
      }

      console.log('[WebSearch] ? Wikipedia extraction complete:', results.length, 'results');
      return results;
      
    } catch (error: any) {
      console.error('[WebSearch] ==========================================');
      console.error('[WebSearch] WIKIPEDIA SEARCH ERROR:');
      console.error('[WebSearch] Query:', query);
      console.error('[WebSearch] Error message:', error?.message ?? String(error));
      console.error('[WebSearch] Error stack:', error?.stack ?? 'No stack trace');
      console.error('[WebSearch] ==========================================');
      return []; // Always return valid array, never throw
    }
  }

  /**
   * Combine and rank results from multiple sources
   */
  private combineAndRankResults(
    duckResults: SearchResult[],
    wikiResults: SearchResult[]
  ): SearchResult[] {
    const combined = [...(duckResults ?? []), ...(wikiResults ?? [])];

    // Remove duplicates based on URL
    const unique = combined.filter(
      (result, index, self) =>
        index === self.findIndex((r) => (r.link || '') === (result.link || '') && (result.link || '') !== '')
    );

    // Calculate final relevance score
    unique.forEach((result) => {
      let score = result.relevanceScore;

      // Boost trusted domains
      if (this.TRUSTED_DOMAINS.some((domain) => result.domain?.includes(domain) ?? false)) {
        score += 0.2;
      }

      // Boost Wikipedia
      if (result.domain?.includes('wikipedia') ?? false) {
        score += 0.15;
      }

      // Boost results with longer snippets (more informative)
      if ((result.snippet?.length ?? 0) > 200) {
        score += 0.1;
      }

      result.relevanceScore = Math.min(score, 1.0);
    });

    // Sort by relevance score
    unique.sort((a, b) => b.relevanceScore - a.relevanceScore);

    return (unique ?? []).slice(0, this.MAX_RESULTS);
  }

  /**
   * Synthesize information from multiple sources
   */
  private synthesizeInformation(
    results: SearchResult[],
    query: string
  ): { keyPoints: string[]; summary: string; confidence: number } {
    if (!results || !Array.isArray(results) || results.length === 0) {
      return {
        keyPoints: [],
        summary: 'No information found.',
        confidence: 0,
      };
    }

    // Extract key points from top results
    const keyPoints: string[] = [];
    const sentences: string[] = [];

    for (const result of (results ?? []).slice(0, 3)) {
      // Split snippet into sentences
      const resultSentences = (result.snippet || '')
        .split(/[.!?]/)
        .map((s) => s.trim())
        .filter((s) => s.length > 20);

      sentences.push(...resultSentences);

      // Extract key facts (sentences with numbers, names, etc.)
      for (const sentence of resultSentences.slice(0, 2)) {
        if (
          sentence.match(/\d+/) || // Contains numbers
          sentence.match(/^[A-Z]/) || // Starts with capital
          sentence.length > 40
        ) {
          keyPoints.push(sentence);
        }
      }
    }

    // Create summary from first few sentences
    const summary = sentences.slice(0, 3).join('. ') + '.';

    // Calculate confidence based on number of sources and their quality
    const confidence = Math.min(
      0.5 + (results.length / 10) * 0.3 + (results[0]?.relevanceScore || 0) * 0.2,
      1.0
    );

    return {
      keyPoints: (keyPoints ?? []).slice(0, 5), // Top 5 key points
      summary,
      confidence,
    };
  }

  /**
   * Create main answer from search results
   */
  private createMainAnswer(
    query: string,
    results: SearchResult[],
    synthesized: { summary: string; confidence: number }
  ): string {
    console.log('[WebSearch] ðŸ“ Creating main answer from', results.length, 'results');
    
    if (results.length === 0) {
      console.log('[WebSearch] âš ï¸ No results to create answer from');
      return "I searched online but couldn't find specific information about that, sir. Could you rephrase your question or be more specific?";
    }

    const topResult = results[0];
    const lower = query.toLowerCase();

    console.log('[WebSearch] ðŸ“ Top result:', {
      source: topResult.source,
      snippet: topResult.snippet.substring(0, 100),
      relevance: topResult.relevanceScore,
    });

    // Direct answer format for definition questions
    if (lower.startsWith('what is') || lower.startsWith('who is')) {
      let answer = topResult.snippet;

      // Add source attribution
      if (topResult.source === 'Wikipedia') {
        answer += `\n\nðŸ“š Source: Wikipedia`;
      } else if (topResult.link) {
        answer += `\n\nðŸ”— Source: ${topResult.domain}`;
      }

      console.log('[WebSearch] âœ… Created definition answer:', answer.substring(0, 100));
      return answer;
    }

    // For other questions, use synthesized summary
    console.log('[WebSearch] âœ… Using synthesized summary');
    
    // Conversational format for other questions
    let answer = `Based on what I found from ${results.length} source${results.length > 1 ? 's' : ''}:\n\n`;
    answer += synthesized.summary;

    // Add key points if available
    if (synthesized.keyPoints && Array.isArray(synthesized.keyPoints) && synthesized.keyPoints.length > 0) {
      answer += `\n\nKey points:\n`;
      synthesized.keyPoints.slice(0, 3).forEach((point, i) => {
        answer += `${i + 1}. ${point}\n`;
      });
    }

    // Add source
    answer += `\nðŸ“š Primary source: ${topResult.source}`;

    return answer;
  }

  /**
   * Generate related questions based on search results
   */
  private generateRelatedQuestions(query: string, results: SearchResult[]): string[] {
    const questions: string[] = [];
    const lower = query.toLowerCase();

    // Question templates based on query type
    if (lower.startsWith('what')) {
      questions.push(`How does ${query.replace(/^what is /i, '')} work?`);
      questions.push(`Why is ${query.replace(/^what is /i, '')} important?`);
    } else if (lower.startsWith('how')) {
      questions.push(`What are the benefits of ${query.replace(/^how to /i, '')}?`);
      questions.push(`When should I ${query.replace(/^how to /i, '')}?`);
    } else if (lower.startsWith('why')) {
      questions.push(`How does ${query.replace(/^why /i, '')} happen?`);
      questions.push(`What are the effects of ${query.replace(/^why /i, '')}?`);
    }

    // Extract related topics from results
    for (const result of (results ?? []).slice(0, 3)) {
      // Look for "also", "related", "similar" patterns in snippets
      const relatedMatch = (result.snippet || '').match(/(?:also|related to|similar to) ([^.,]+)/i);
      if (relatedMatch) {
        questions.push(`Tell me about ${relatedMatch[1]}`);
      }
    }

    return (questions ?? []).slice(0, 3); // Top 3 related questions
  }

  /**
   * Generate follow-up suggestions
   */
  private generateFollowUpSuggestions(query: string, results: SearchResult[]): string[] {
    const suggestions: string[] = [];

    if (results && Array.isArray(results) && results.length > 1) {
      suggestions.push('Show me more details');
      suggestions.push('Compare different sources');
    }

    if (results && Array.isArray(results) && results.some((r) => r.link)) {
      suggestions.push('Open full article');
    }

    suggestions.push('Search for something else');
    suggestions.push('Explain this in simpler terms');

    return (suggestions ?? []).slice(0, 4);
  }

  /**
   * Extract domain from URL
   */
  private extractDomain(url: string): string {
    try {
      if (!url) return 'unknown';
      const urlObj = new URL(url);
      return urlObj.hostname.replace('www.', '');
    } catch {
      return 'unknown';
    }
  }

  /**
   * Create fallback response when enhanced search fails
   */
  private createFallbackResponse(query: string, results: SearchResult[]): EnhancedSearchResponse {
    if (results && Array.isArray(results) && results.length > 0) {
      const mainResult = results[0];
      return {
        query,
        mainAnswer: mainResult.snippet || 'No information available',
        sources: results,
        relatedQuestions: [],
        synthesizedInfo: {
          keyPoints: [mainResult.snippet || ''],
          summary: mainResult.snippet || 'No information available',
          confidence: 0.6,
        },
        followUpSuggestions: ['Search again', 'Try different keywords'],
      };
    }

    return {
      query,
      mainAnswer: "I couldn't find information about that, sir. Try rephrasing your question or being more specific.",
      sources: [],
      relatedQuestions: [],
      synthesizedInfo: {
        keyPoints: [],
        summary: 'No results found',
        confidence: 0,
      },
      followUpSuggestions: ['Rephrase question', 'Be more specific', 'Try different keywords'],
    };
  }

  /**
   * Quick search for simple queries (faster, single source)
   */
  async quickSearch(query: string): Promise<{ answer: string; source: string }> {
    try {
      const results = await this.searchSearXNG(query);
      
      if (results && Array.isArray(results) && results.length > 0) {
        return {
          answer: results[0].snippet,
          source: results[0].source,
        };
      }

      return {
        answer: 'No results found.',
        source: 'none',
      };
    } catch (error) {
      console.error('[WebSearch] Quick search error:', error);
      return {
        answer: 'Search error occurred.',
        source: 'error',
      };
    }
  }
}

// Singleton
export const webSearchEngine = new LightWebSearchEngine();







