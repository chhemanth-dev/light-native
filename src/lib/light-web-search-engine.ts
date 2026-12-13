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

  // Task 5.1: Circuit breaker state management
  private circuitBreakers = new Map<string, { failures: number; lastFailure: number; isOpen: boolean }>();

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
   * Task 5.2: Calculate exponential backoff with jitter
   * Returns delay in milliseconds with random jitter (0-500ms)
   */
  private calculateBackoff(attemptNumber: number): number {
    const baseDelay = Math.min(1000 * Math.pow(2, attemptNumber), 16000);
    const jitter = Math.random() * 500;
    return baseDelay + jitter;
  }

  /**
   * Search SearXNG (100% free, no API key required)
   * Uses public SearXNG instance for web search
   * With exponential backoff, circuit breaker, and Retry-After support
   */
  private async searchSearXNG(query: string): Promise<SearchResult[]> {
    console.log('[WebSearch] 🔍 Starting SearXNG search for:', query);
    
    try {
      const instances = ['https://searx.be', 'https://search.sapti.me', 'https://searx.tiekoetter.com'];
      const instanceAttempts = new Map<string, number>();
      let lastError: any = null;

      for (const instance of instances) {
        try {
          // Task 5.1: Circuit breaker check - skip instance if circuit is open
          const breaker = this.circuitBreakers.get(instance);
          if (breaker?.isOpen && Date.now() - breaker.lastFailure < 60000) {
            const remainingCooldown = Math.ceil((60000 - (Date.now() - breaker.lastFailure)) / 1000);
            console.log('[WebSearch] 🔌 Circuit breaker open, skipping instance:', instance);
            console.log('[WebSearch]    - Cooldown remaining:', remainingCooldown, 'seconds');
            console.log('[WebSearch]    - Circuit breaker status:', breaker);
            continue;
          }

          // Task 5.2: Apply exponential backoff with jitter before retry
          const attemptNumber = instanceAttempts.get(instance) ?? 0;
          if (attemptNumber > 0) {
            const backoffMs = this.calculateBackoff(attemptNumber);
            console.log('[WebSearch] ⏳ Applying backoff:', Math.round(backoffMs), 'ms for attempt:', attemptNumber + 1);
            await new Promise(resolve => setTimeout(resolve, backoffMs));
          }

          const url = `${instance}/search?q=${encodeURIComponent(query)}&format=json&categories=general`;
          console.log('[WebSearch] 🌐 Trying SearXNG instance:', instance, '(attempt', attemptNumber + 1, ')');
          
          const response = await fetch(url, { headers: { 'User-Agent': 'Light-Native-Assistant/1.0' } });
          console.log('[WebSearch] 📡 Response status:', response.status, response.statusText);

          if (!response.ok) {
            console.warn('[WebSearch] ⚠️  SearXNG instance returned error:', response.status);
            
            // Task 5.3: Parse and respect Retry-After header
            const retryAfter = response.headers.get('Retry-After');
            if (retryAfter) {
              const retryMs = parseInt(retryAfter) * 1000;
              console.log('[WebSearch] ⏱️  Respecting Retry-After:', retryAfter, 'seconds');
              await new Promise(resolve => setTimeout(resolve, retryMs));
            }

            // Track failure attempt
            instanceAttempts.set(instance, attemptNumber + 1);
            
            // Task 5.1: Update circuit breaker state after failure
            const currentBreaker = this.circuitBreakers.get(instance) || { failures: 0, lastFailure: 0, isOpen: false };
            const newFailures = currentBreaker.failures + 1;
            
            if (newFailures >= 3) {
              // Open circuit breaker after 3 consecutive failures
              this.circuitBreakers.set(instance, {
                failures: newFailures,
                lastFailure: Date.now(),
                isOpen: true
              });
              console.log('[WebSearch] 🔌 Circuit breaker activated for:', instance);
              console.log('[WebSearch]    - Consecutive failures:', newFailures);
              console.log('[WebSearch]    - Cooldown period: 60 seconds');
            } else {
              this.circuitBreakers.set(instance, {
                failures: newFailures,
                lastFailure: Date.now(),
                isOpen: false
              });
              console.log('[WebSearch] 📊 Circuit breaker status:', instance, '- failures:', newFailures, '/3');
            }
            
            lastError = new Error(`HTTP ${response.status}: ${response.statusText}`);
            continue;
          }

          let data: any;
          try {
            data = await response.json();
          } catch (parseError: any) {
            console.warn('[WebSearch] ⚠️  JSON parse failed for instance:', instance);
            instanceAttempts.set(instance, attemptNumber + 1);
            lastError = parseError;
            continue;
          }

          if (!data?.results || !Array.isArray(data.results)) {
            console.warn('[WebSearch] ⚠️  Invalid response structure from:', instance);
            instanceAttempts.set(instance, attemptNumber + 1);
            lastError = new Error('Invalid response structure');
            continue;
          }

          // Task 5.1: Reset circuit breaker on successful response
          this.circuitBreakers.set(instance, { failures: 0, lastFailure: 0, isOpen: false });
          console.log('[WebSearch] ✅ Circuit breaker reset for:', instance);

          console.log('[WebSearch] ✅ SearXNG response received from:', instance);
          console.log('[WebSearch]    - Results count:', data.results.length);

          const results: SearchResult[] = [];
          for (const item of (data.results ?? []).slice(0, 10)) {
            if (!item?.url || !item?.title) continue;
            results.push({
              title: item.title ?? 'Untitled',
              snippet: item.content ?? item.title ?? '',
              link: item.url,
              source: item.engine ?? 'SearXNG',
              relevanceScore: item.score ?? 0.5,
              domain: this.extractDomain(item.url),
            });
          }

          console.log('[WebSearch] ✅ SearXNG extraction complete:', results.length, 'results');
          return results;

        } catch (instanceError: any) {
          console.warn('[WebSearch] ⚠️  Error with instance:', instance, instanceError?.message ?? String(instanceError));
          const attemptNumber = instanceAttempts.get(instance) ?? 0;
          instanceAttempts.set(instance, attemptNumber + 1);
          lastError = instanceError;
          continue;
        }
      }

      // Task 5.4: Graceful fallback when all instances fail
      console.error('[WebSearch] ==========================================');
      console.error('[WebSearch] ALL SEARXNG INSTANCES FAILED:');
      console.error('[WebSearch] Query:', query);
      console.error('[WebSearch] Last error:', lastError?.message ?? String(lastError));
      console.error('[WebSearch] ==========================================');
      
      return [{
        title: 'Search Temporarily Unavailable',
        snippet: 'All search instances are experiencing high traffic. Please try again in a moment.',
        link: '',
        source: 'System',
        relevanceScore: 0,
        domain: ''
      }];

    } catch (error: any) {
      console.error('[WebSearch] ==========================================');
      console.error('[WebSearch] SEARXNG SEARCH ERROR:');
      console.error('[WebSearch] Query:', query);
      console.error('[WebSearch] Error message:', error?.message ?? String(error));
      console.error('[WebSearch] Error stack:', error?.stack ?? 'No stack trace');
      console.error('[WebSearch] ==========================================');
      
      // Task 5.4: Return graceful fallback instead of empty array
      return [{
        title: 'Search Temporarily Unavailable',
        snippet: 'All search instances are experiencing high traffic. Please try again in a moment.',
        link: '',
        source: 'System',
        relevanceScore: 0,
        domain: ''
      }];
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
    console.log('[WebSearch] 📝 Creating main answer from', results.length, 'results');
    
    if (results.length === 0) {
      console.log('[WebSearch] ⚠️ No results to create answer from');
      return "I searched online but couldn't find specific information about that, sir. Could you rephrase your question or be more specific?";
    }

    const topResult = results[0];
    const lower = query.toLowerCase();

    console.log('[WebSearch] 📝 Top result:', {
      source: topResult.source,
      snippet: topResult.snippet.substring(0, 100),
      relevance: topResult.relevanceScore,
    });

    // Direct answer format for definition questions
    if (lower.startsWith('what is') || lower.startsWith('who is')) {
      let answer = topResult.snippet;

      // Add source attribution
      if (topResult.source === 'Wikipedia') {
        answer += `\n\n📚 Source: Wikipedia`;
      } else if (topResult.link) {
        answer += `\n\n🔗 Source: ${topResult.domain}`;
      }

      console.log('[WebSearch] ✅ Created definition answer:', answer.substring(0, 100));
      return answer;
    }

    // For other questions, use synthesized summary
    console.log('[WebSearch] ✅ Using synthesized summary');
    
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
    answer += `\n📚 Primary source: ${topResult.source}`;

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







