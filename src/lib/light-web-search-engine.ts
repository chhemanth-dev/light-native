/**
 * Light Web Search Engine - FIXED VERSION
 * Uses DuckDuckGo Instant Answer API as PRIMARY (most reliable)
 * Proper error capture with REAL diagnostic information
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
  
  // Track errors for diagnostics
  private lastErrorDetails: { source: string; error: any; timestamp: number } | null = null;

  /**
   * PRIMARY SEARCH METHOD - Uses DuckDuckGo Instant Answer API
   * This is the most reliable free search API
   */
  async enhancedSearch(query: string): Promise<EnhancedSearchResponse> {
    console.log('[WebSearch] ====== NEW SEARCH REQUEST ======');
    console.log('[WebSearch] Query:', query);
    console.log('[WebSearch] Timestamp:', new Date().toISOString());
    
    this.lastErrorDetails = null;

    try {
      // TRY DUCKDUCKGO FIRST (most reliable)
      console.log('[WebSearch] Step 1: Trying DuckDuckGo Instant Answer API...');
      const ddgResult = await this.searchDuckDuckGo(query);
      
      if (ddgResult && ddgResult.length > 0) {
        console.log('[WebSearch] ✅ DuckDuckGo returned', ddgResult.length, 'results');
        return this.createSuccessResponse(query, ddgResult);
      }
      
      console.log('[WebSearch] DuckDuckGo returned no results, trying Wikipedia...');
      
      // FALLBACK TO WIKIPEDIA
      const wikiResult = await this.searchWikipedia(query);
      
      if (wikiResult && wikiResult.length > 0) {
        console.log('[WebSearch] ✅ Wikipedia returned', wikiResult.length, 'results');
        return this.createSuccessResponse(query, wikiResult);
      }
      
      // FINAL FALLBACK - Return user-friendly message
      console.log('[WebSearch] All sources failed, returning fallback response');
      return this.createFallbackResponse(query, []);
      
    } catch (error: any) {
      // CAPTURE REAL ERROR DETAILS
      this.lastErrorDetails = {
        source: 'enhancedSearch',
        error: error,
        timestamp: Date.now()
      };
      
      console.error('[WebSearch] ====== CRITICAL ERROR ======');
      console.error('[WebSearch] Error Type:', error?.constructor?.name || 'Unknown');
      console.error('[WebSearch] Error Message:', error?.message || String(error));
      console.error('[WebSearch] Error Stack:', error?.stack || 'No stack available');
      console.error('[WebSearch] Full Error Object:', JSON.stringify(error, Object.getOwnPropertyNames(error)));
      console.error('[WebSearch] =============================');
      
      return this.createFallbackResponse(query, []);
    }
  }

  /**
   * DuckDuckGo Instant Answer API - PRIMARY SEARCH
   * Free, reliable, no API key needed
   */
  private async searchDuckDuckGo(query: string): Promise<SearchResult[]> {
    console.log('[WebSearch] 🌐 DuckDuckGo: Starting search for:', query);
    
    const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`;
    console.log('[WebSearch] 🌐 DuckDuckGo URL:', url);
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      console.log('[WebSearch] ⏱️ DuckDuckGo request timeout after 10 seconds');
      controller.abort();
    }, 10000);

    try {
      console.log('[WebSearch] 🌐 DuckDuckGo: Fetching...');
      const startTime = Date.now();
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'LightNativeAssistant/1.0',
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      const elapsed = Date.now() - startTime;
      console.log('[WebSearch] 📡 DuckDuckGo response:', response.status, response.statusText, '(' + elapsed + 'ms)');

      if (!response.ok) {
        console.error('[WebSearch] ❌ DuckDuckGo HTTP error:', response.status, response.statusText);
        
        // Try to read error response body
        try {
          const errorBody = await response.text();
          console.error('[WebSearch] ❌ DuckDuckGo error body:', errorBody.substring(0, 500));
        } catch (e) {
          console.error('[WebSearch] ❌ Could not read error body');
        }
        
        return [];
      }

      console.log('[WebSearch] 📖 DuckDuckGo: Parsing JSON response...');
      const data = await response.json();
      
      console.log('[WebSearch] 📊 DuckDuckGo response keys:', Object.keys(data).join(', '));
      console.log('[WebSearch] 📊 DuckDuckGo Answer:', data.Answer ? 'Present' : 'None');
      console.log('[WebSearch] 📊 DuckDuckGo Abstract:', data.Abstract ? data.Abstract.substring(0, 100) + '...' : 'None');
      console.log('[WebSearch] 📊 DuckDuckGo RelatedTopics:', data.RelatedTopics?.length || 0, 'items');

      const results: SearchResult[] = [];

      // Extract abstract (main answer)
      if (data.Abstract || data.AbstractText) {
        results.push({
          title: data.Heading || query,
          snippet: data.AbstractText || data.Abstract,
          link: data.AbstractURL || '',
          source: data.AbstractSource || 'DuckDuckGo',
          relevanceScore: 1.0,
          domain: this.extractDomain(data.AbstractURL || ''),
        });
        console.log('[WebSearch] ✅ Extracted abstract result');
      }

      // Extract instant answer
      if (data.Answer) {
        results.push({
          title: 'Instant Answer',
          snippet: typeof data.Answer === 'string' ? data.Answer : JSON.stringify(data.Answer),
          link: '',
          source: 'DuckDuckGo Instant Answer',
          relevanceScore: 1.0,
          domain: 'duckduckgo.com',
        });
        console.log('[WebSearch] ✅ Extracted instant answer');
      }

      // Extract related topics
      if (data.RelatedTopics && Array.isArray(data.RelatedTopics)) {
        for (const topic of data.RelatedTopics.slice(0, 5)) {
          if (topic.Text && topic.FirstURL) {
            results.push({
              title: topic.Text.split(' - ')[0] || 'Related',
              snippet: topic.Text,
              link: topic.FirstURL,
              source: 'DuckDuckGo',
              relevanceScore: 0.7,
              domain: this.extractDomain(topic.FirstURL),
            });
          }
        }
        console.log('[WebSearch] ✅ Extracted', Math.min(5, data.RelatedTopics.length), 'related topics');
      }

      console.log('[WebSearch] ✅ DuckDuckGo total results:', results.length);
      return results;

    } catch (error: any) {
      clearTimeout(timeoutId);
      
      console.error('[WebSearch] ====== DUCKDUCKGO ERROR ======');
      console.error('[WebSearch] Error Type:', error?.constructor?.name || 'Unknown');
      console.error('[WebSearch] Error Message:', error?.message || String(error));
      
      if (error?.name === 'AbortError') {
        console.error('[WebSearch] Request was aborted (timeout)');
      } else if (error?.message?.includes('Network request failed')) {
        console.error('[WebSearch] Network request failed - check internet connection');
      } else if (error?.message?.includes('JSON')) {
        console.error('[WebSearch] JSON parsing failed');
      }
      
      console.error('[WebSearch] Error Stack:', error?.stack || 'No stack');
      console.error('[WebSearch] ==============================');
      
      return [];
    }
  }

  /**
   * Wikipedia Search - FALLBACK
   */
  private async searchWikipedia(query: string): Promise<SearchResult[]> {
    console.log('[WebSearch] 📚 Wikipedia: Starting search for:', query);
    
    const url = `https://en.wikipedia.org/w/api.php?action=opensearch&format=json&search=${encodeURIComponent(query)}&limit=5`;
    console.log('[WebSearch] 📚 Wikipedia URL:', url);
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    try {
      const response = await fetch(url, {
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      console.log('[WebSearch] 📚 Wikipedia response:', response.status);

      if (!response.ok) {
        console.error('[WebSearch] ❌ Wikipedia HTTP error:', response.status);
        return [];
      }

      const data = await response.json();
      console.log('[WebSearch] 📚 Wikipedia data:', Array.isArray(data) ? 'Valid array, length: ' + data.length : 'Invalid format');

      if (!Array.isArray(data) || data.length < 4) {
        console.log('[WebSearch] ⚠️ Wikipedia response format unexpected');
        return [];
      }

      const [searchTerm, titles, descriptions, urls] = data;
      const results: SearchResult[] = [];

      const minLength = Math.min(titles?.length || 0, descriptions?.length || 0, urls?.length || 0);
      console.log('[WebSearch] 📚 Wikipedia extracting', minLength, 'results');

      for (let i = 0; i < minLength; i++) {
        if (titles[i] && urls[i]) {
          results.push({
            title: titles[i],
            snippet: descriptions[i] || '',
            link: urls[i],
            source: 'Wikipedia',
            relevanceScore: 0.95,
            domain: 'wikipedia.org',
          });
        }
      }

      console.log('[WebSearch] ✅ Wikipedia results:', results.length);
      return results;

    } catch (error: any) {
      clearTimeout(timeoutId);
      console.error('[WebSearch] ❌ Wikipedia error:', error?.message || String(error));
      return [];
    }
  }

  /**
   * Create success response from results
   */
  private createSuccessResponse(query: string, results: SearchResult[]): EnhancedSearchResponse {
    const mainAnswer = this.createMainAnswer(query, results);
    const synthesized = this.synthesizeInformation(results, query);
    
    return {
      query,
      mainAnswer,
      sources: results.slice(0, 5),
      relatedQuestions: this.generateRelatedQuestions(query, results),
      synthesizedInfo: synthesized,
      followUpSuggestions: this.generateFollowUpSuggestions(query, results),
    };
  }

  /**
   * Create main answer from results
   */
  private createMainAnswer(query: string, results: SearchResult[]): string {
    if (!results || results.length === 0) {
      return "I searched online but couldn't find specific information about that, sir. Could you rephrase your question or be more specific?";
    }

    const topResult = results[0];
    const lower = query.toLowerCase();

    if (lower.startsWith('what is') || lower.startsWith('who is') || lower.startsWith('what are')) {
      let answer = topResult.snippet;
      if (topResult.source === 'Wikipedia') {
        answer += `\n\n📚 Source: Wikipedia`;
      } else if (topResult.domain) {
        answer += `\n\n🔗 Source: ${topResult.domain}`;
      }
      return answer;
    }

    let answer = `Based on what I found from ${results.length} source${results.length > 1 ? 's' : ''}:\n\n`;
    answer += topResult.snippet;
    answer += `\n\n📚 Primary source: ${topResult.source}`;

    return answer;
  }

  /**
   * Synthesize information from results
   */
  private synthesizeInformation(results: SearchResult[], query: string): { keyPoints: string[]; summary: string; confidence: number } {
    if (!results || results.length === 0) {
      return { keyPoints: [], summary: 'No information found.', confidence: 0 };
    }

    const keyPoints: string[] = [];
    for (const result of results.slice(0, 3)) {
      const sentences = (result.snippet || '').split(/[.!?]/).filter(s => s.trim().length > 20);
      keyPoints.push(...sentences.slice(0, 2));
    }

    return {
      keyPoints: keyPoints.slice(0, 5),
      summary: results[0]?.snippet || 'No summary available.',
      confidence: Math.min(0.5 + (results.length / 10) * 0.3 + (results[0]?.relevanceScore || 0) * 0.2, 1.0),
    };
  }

  /**
   * Generate related questions
   */
  private generateRelatedQuestions(query: string, results: SearchResult[]): string[] {
    const questions: string[] = [];
    const lower = query.toLowerCase();

    if (lower.startsWith('what')) {
      questions.push(`How does ${query.replace(/^what is /i, '')} work?`);
    } else if (lower.startsWith('how')) {
      questions.push(`What are the benefits of ${query.replace(/^how to /i, '')}?`);
    }

    return questions.slice(0, 3);
  }

  /**
   * Generate follow-up suggestions
   */
  private generateFollowUpSuggestions(query: string, results: SearchResult[]): string[] {
    return ['Show me more details', 'Search for something else', 'Explain this in simpler terms'].slice(0, 3);
  }

  /**
   * Create fallback response when all sources fail
   */
  private createFallbackResponse(query: string, results: SearchResult[]): EnhancedSearchResponse {
    return {
      query,
      mainAnswer: "I searched the web but couldn't find reliable information about that, sir. Could you rephrase your question or provide more context?",
      sources: results,
      relatedQuestions: [],
      synthesizedInfo: { keyPoints: [], summary: 'No results found', confidence: 0 },
      followUpSuggestions: ['Rephrase question', 'Be more specific', 'Try different keywords'],
    };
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
   * Get last error details for diagnostics
   */
  getLastError(): { source: string; error: any; timestamp: number } | null {
    return this.lastErrorDetails;
  }

  /**
   * Quick search for simple queries
   */
  async quickSearch(query: string): Promise<{ answer: string; source: string }> {
    const results = await this.searchDuckDuckGo(query);
    if (results && results.length > 0) {
      return { answer: results[0].snippet, source: results[0].source };
    }
    return { answer: 'No results found.', source: 'none' };
  }
}

// Singleton
export const webSearchEngine = new LightWebSearchEngine();
