/**
 * Preservation Property Tests - Web Search Array Operations
 * 
 * **Property 2: Preservation - Valid Array Behavior Unchanged**
 * 
 * This test suite validates that for all inputs where the bug condition does NOT hold
 * (properly defined arrays with valid data), the fixed functions produce the same results
 * as the original function.
 * 
 * **IMPORTANT**: This test runs on UNFIXED code to establish baseline behavior.
 * 
 * **EXPECTED OUTCOME**: Tests PASS on unfixed code (confirms baseline to preserve)
 * 
 * **Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8**
 */

import { LightWebSearchEngine, SearchResult, EnhancedSearchResponse } from '../light-web-search-engine';

/**
 * Property-Based Test Generator for Valid Inputs
 * Generates properly structured API responses and function parameters
 */
class ValidInputGenerator {
  /**
   * Generate valid DuckDuckGo API response with Abstract and RelatedTopics
   */
  static generateValidDuckDuckGoResponse(): any {
    return {
      Abstract: 'Elon Musk is a business magnate and investor. He is the founder, CEO, and chief engineer of SpaceX.',
      Heading: 'Elon Musk',
      AbstractURL: 'https://en.wikipedia.org/wiki/Elon_Musk',
      RelatedTopics: [
        {
          Text: 'SpaceX is an American aerospace manufacturer founded by Elon Musk in 2002.',
          FirstURL: 'https://en.wikipedia.org/wiki/SpaceX',
        },
        {
          Text: 'Tesla, Inc. is an American multinational automotive and clean energy company.',
          FirstURL: 'https://en.wikipedia.org/wiki/Tesla,_Inc.',
          Topics: [
            {
              Text: 'Tesla Model S is an all-electric five-door liftback sedan.',
              FirstURL: 'https://en.wikipedia.org/wiki/Tesla_Model_S',
            },
            {
              Text: 'Tesla Model 3 is a battery electric mid-size sedan.',
              FirstURL: 'https://en.wikipedia.org/wiki/Tesla_Model_3',
            },
          ],
        },
        {
          Text: 'Neuralink Corporation is an American neurotechnology company.',
          FirstURL: 'https://en.wikipedia.org/wiki/Neuralink',
        },
      ],
      Infobox: {
        content: [
          { label: 'Born', value: 'June 28, 1971' },
          { label: 'Birthplace', value: 'Pretoria, South Africa' },
          { label: 'Occupation', value: 'Business magnate, investor' },
        ],
      },
    };
  }

  /**
   * Generate another valid DuckDuckGo response (different query)
   */
  static generateValidDuckDuckGoResponse2(): any {
    return {
      Abstract: 'JavaScript is a high-level, interpreted programming language. It is a language which is also characterized as dynamic, weakly typed, prototype-based and multi-paradigm.',
      Heading: 'JavaScript',
      AbstractURL: 'https://en.wikipedia.org/wiki/JavaScript',
      RelatedTopics: [
        {
          Text: 'TypeScript is a strongly typed programming language that builds on JavaScript.',
          FirstURL: 'https://en.wikipedia.org/wiki/TypeScript',
        },
        {
          Text: 'Node.js is an open-source, cross-platform JavaScript runtime environment.',
          FirstURL: 'https://en.wikipedia.org/wiki/Node.js',
        },
      ],
      Infobox: {
        content: [
          { label: 'First appeared', value: 'December 4, 1995' },
          { label: 'Designer', value: 'Brendan Eich' },
        ],
      },
    };
  }

  /**
   * Generate valid Wikipedia API response [query, titles[], descriptions[], urls[]]
   */
  static generateValidWikipediaResponse(): any {
    return [
      'artificial intelligence',
      [
        'Artificial intelligence',
        'Artificial intelligence (disambiguation)',
        'History of artificial intelligence',
        'AI alignment',
        'AI takeover',
      ],
      [
        'Intelligence demonstrated by machines',
        '',
        'Aspect of history',
        'Machine learning research field',
        'Hypothetical scenario',
      ],
      [
        'https://en.wikipedia.org/wiki/Artificial_intelligence',
        'https://en.wikipedia.org/wiki/Artificial_intelligence_(disambiguation)',
        'https://en.wikipedia.org/wiki/History_of_artificial_intelligence',
        'https://en.wikipedia.org/wiki/AI_alignment',
        'https://en.wikipedia.org/wiki/AI_takeover',
      ],
    ];
  }

  /**
   * Generate valid SearchResult array with all properties defined
   */
  static generateValidSearchResults(): SearchResult[] {
    return [
      {
        title: 'Introduction to Machine Learning',
        snippet: 'Machine learning is a subset of artificial intelligence. It enables computers to learn from data without being explicitly programmed. The field has seen tremendous growth in recent years.',
        link: 'https://en.wikipedia.org/wiki/Machine_learning',
        source: 'Wikipedia',
        relevanceScore: 0.95,
        domain: 'wikipedia.org',
      },
      {
        title: 'Deep Learning Fundamentals',
        snippet: 'Deep learning is a subset of machine learning based on artificial neural networks. It has revolutionized computer vision, natural language processing, and speech recognition.',
        link: 'https://en.wikipedia.org/wiki/Deep_learning',
        source: 'Wikipedia',
        relevanceScore: 0.90,
        domain: 'wikipedia.org',
      },
      {
        title: 'Neural Networks Overview',
        snippet: 'Neural networks are computing systems inspired by biological neural networks. They consist of interconnected nodes that process information using a connectionist approach.',
        link: 'https://example.com/neural-networks',
        source: 'DuckDuckGo',
        relevanceScore: 0.85,
        domain: 'example.com',
      },
    ];
  }

  /**
   * Generate valid SearchResult array with duplicate links (for deduplication test)
   */
  static generateSearchResultsWithDuplicates(): SearchResult[] {
    return [
      {
        title: 'Machine Learning',
        snippet: 'First result about machine learning',
        link: 'https://en.wikipedia.org/wiki/Machine_learning',
        source: 'Wikipedia',
        relevanceScore: 0.95,
        domain: 'wikipedia.org',
      },
      {
        title: 'Machine Learning (DuckDuckGo)',
        snippet: 'Second result about machine learning - same link',
        link: 'https://en.wikipedia.org/wiki/Machine_learning',
        source: 'DuckDuckGo',
        relevanceScore: 0.90,
        domain: 'wikipedia.org',
      },
      {
        title: 'Deep Learning',
        snippet: 'Different result about deep learning',
        link: 'https://en.wikipedia.org/wiki/Deep_learning',
        source: 'Wikipedia',
        relevanceScore: 0.88,
        domain: 'wikipedia.org',
      },
    ];
  }

  /**
   * Generate SearchResult array with varying snippet lengths
   */
  static generateSearchResultsWithVariousSnippets(): SearchResult[] {
    return [
      {
        title: 'Short snippet',
        snippet: 'This is a short snippet. Only two sentences here.',
        link: 'https://example.com/1',
        source: 'DuckDuckGo',
        relevanceScore: 0.8,
        domain: 'example.com',
      },
      {
        title: 'Long snippet',
        snippet: 'This is a much longer snippet with multiple sentences. The first sentence introduces the topic. The second sentence provides more detail. The third sentence adds even more context. The fourth sentence contains a number: 42. The fifth sentence wraps up the discussion! The sixth sentence asks a question? The seventh sentence provides an answer.',
        link: 'https://example.com/2',
        source: 'Wikipedia',
        relevanceScore: 0.9,
        domain: 'wikipedia.org',
      },
      {
        title: 'Medium snippet',
        snippet: 'This snippet is medium length. It has several sentences. Each sentence contains relevant information. The content is well-structured.',
        link: 'https://example.com/3',
        source: 'DuckDuckGo',
        relevanceScore: 0.85,
        domain: 'example.com',
      },
    ];
  }

  /**
   * Generate valid synthesized info with keyPoints array
   */
  static generateValidSynthesizedInfo(): any {
    return {
      keyPoints: [
        'Machine learning enables computers to learn from data',
        'Deep learning is based on artificial neural networks',
        'Neural networks consist of interconnected nodes',
        'The field has seen tremendous growth in recent years',
        'Applications include computer vision and natural language processing',
      ],
      summary: 'Machine learning is a subset of artificial intelligence. Deep learning is based on neural networks. Applications include computer vision.',
      confidence: 0.92,
    };
  }
}

/**
 * Baseline Behavior Capturer
 * Captures behavior on UNFIXED code to establish preservation requirements
 */
class PreservationTestSuite {
  private testResults: Array<{ name: string; passed: boolean; error?: string; baseline?: any }> = [];
  private engine: LightWebSearchEngine;

  constructor() {
    this.engine = new LightWebSearchEngine();
  }

  /**
   * Test 1: searchDuckDuckGo preserves parsing behavior for valid Abstract
   */
  async testValidDuckDuckGoAbstractParsing(): Promise<void> {
    console.log('\n✅ Preservation Test 1: Valid DuckDuckGo Abstract Parsing');
    console.log('Expected: Should parse Abstract into result with snippet and link');
    
    try {
      const mockData = ValidInputGenerator.generateValidDuckDuckGoResponse();
      global.fetch = (() => Promise.resolve({
        ok: true,
        status: 200,
        json: async () => mockData,
      })) as any;

      const results = await (this.engine as any).searchDuckDuckGo('elon musk');
      
      // Verify baseline behavior
      if (results.length > 0) {
        const abstractResult = results.find((r: SearchResult) => r.snippet.includes('business magnate'));
        
        if (abstractResult) {
          console.log('✅ PASS: Abstract parsed correctly');
          console.log(`   Title: ${abstractResult.title}`);
          console.log(`   Source: ${abstractResult.source}`);
          console.log(`   Snippet: ${abstractResult.snippet.substring(0, 60)}...`);
          
          this.testResults.push({
            name: 'Test 1: Valid DuckDuckGo Abstract Parsing',
            passed: true,
            baseline: {
              hasAbstractResult: true,
              source: abstractResult.source,
              hasTitle: !!abstractResult.title,
              hasSnippet: !!abstractResult.snippet,
              hasLink: !!abstractResult.link,
            },
          });
        } else {
          throw new Error('Abstract result not found in results');
        }
      } else {
        throw new Error('No results returned');
      }
    } catch (error: any) {
      console.log('❌ FAIL: Preservation test failed');
      console.log(`   Error: ${error.message}`);
      this.testResults.push({
        name: 'Test 1: Valid DuckDuckGo Abstract Parsing',
        passed: false,
        error: error.message,
      });
    }
  }

  /**
   * Test 2: searchDuckDuckGo preserves RelatedTopics parsing
   */
  async testValidRelatedTopicsParsing(): Promise<void> {
    console.log('\n✅ Preservation Test 2: Valid RelatedTopics Parsing');
    console.log('Expected: Should parse RelatedTopics array into multiple results');
    
    try {
      const mockData = ValidInputGenerator.generateValidDuckDuckGoResponse();
      global.fetch = (() => Promise.resolve({
        ok: true,
        status: 200,
        json: async () => mockData,
      })) as any;

      const results = await (this.engine as any).searchDuckDuckGo('elon musk');
      
      // Count related topic results
      const relatedResults = results.filter((r: SearchResult) => 
        r.source === 'DuckDuckGo Related' || r.source === 'DuckDuckGo'
      );
      
      if (relatedResults.length > 0) {
        console.log('✅ PASS: RelatedTopics parsed correctly');
        console.log(`   Related results count: ${relatedResults.length}`);
        console.log(`   First related: ${relatedResults[0].title.substring(0, 40)}...`);
        
        this.testResults.push({
          name: 'Test 2: Valid RelatedTopics Parsing',
          passed: true,
          baseline: {
            relatedResultsCount: relatedResults.length,
            hasNestedTopics: relatedResults.some((r: SearchResult) => r.snippet.includes('Model')),
          },
        });
      } else {
        throw new Error('No related topic results found');
      }
    } catch (error: any) {
      console.log('❌ FAIL: Preservation test failed');
      console.log(`   Error: ${error.message}`);
      this.testResults.push({
        name: 'Test 2: Valid RelatedTopics Parsing',
        passed: false,
        error: error.message,
      });
    }
  }

  /**
   * Test 3: searchDuckDuckGo preserves Infobox content parsing
   */
  async testValidInfoboxParsing(): Promise<void> {
    console.log('\n✅ Preservation Test 3: Valid Infobox Content Parsing');
    console.log('Expected: Should parse Infobox.content array into formatted result');
    
    try {
      const mockData = ValidInputGenerator.generateValidDuckDuckGoResponse();
      global.fetch = (() => Promise.resolve({
        ok: true,
        status: 200,
        json: async () => mockData,
      })) as any;

      const results = await (this.engine as any).searchDuckDuckGo('elon musk');
      
      // Find infobox result
      const infoboxResult = results.find((r: SearchResult) => r.source === 'DuckDuckGo Infobox');
      
      if (infoboxResult) {
        console.log('✅ PASS: Infobox parsed correctly');
        console.log(`   Title: ${infoboxResult.title}`);
        console.log(`   Snippet: ${infoboxResult.snippet.substring(0, 60)}...`);
        
        this.testResults.push({
          name: 'Test 3: Valid Infobox Content Parsing',
          passed: true,
          baseline: {
            hasInfoboxResult: true,
            snippetContainsLabels: infoboxResult.snippet.includes('Born:'),
          },
        });
      } else {
        throw new Error('Infobox result not found');
      }
    } catch (error: any) {
      console.log('❌ FAIL: Preservation test failed');
      console.log(`   Error: ${error.message}`);
      this.testResults.push({
        name: 'Test 3: Valid Infobox Content Parsing',
        passed: false,
        error: error.message,
      });
    }
  }

  /**
   * Test 4: searchWikipedia preserves valid response parsing
   */
  async testValidWikipediaResponseParsing(): Promise<void> {
    console.log('\n✅ Preservation Test 4: Valid Wikipedia Response Parsing');
    console.log('Expected: Should parse [query, titles[], descriptions[], urls[]] correctly');
    
    try {
      const mockData = ValidInputGenerator.generateValidWikipediaResponse();
      global.fetch = (() => Promise.resolve({
        ok: true,
        status: 200,
        json: async () => mockData,
      })) as any;

      const results = await (this.engine as any).searchWikipedia('artificial intelligence');
      
      if (results.length > 0) {
        console.log('✅ PASS: Wikipedia response parsed correctly');
        console.log(`   Results count: ${results.length}`);
        console.log(`   First title: ${results[0].title}`);
        console.log(`   First URL: ${results[0].link}`);
        
        // Verify all results have Wikipedia source
        const allWikipediaSource = results.every((r: SearchResult) => r.source === 'Wikipedia');
        
        this.testResults.push({
          name: 'Test 4: Valid Wikipedia Response Parsing',
          passed: true,
          baseline: {
            resultsCount: results.length,
            allHaveWikipediaSource: allWikipediaSource,
            allHaveCorrectDomain: results.every((r: SearchResult) => r.domain === 'wikipedia.org'),
            allHaveHighRelevance: results.every((r: SearchResult) => r.relevanceScore === 0.95),
          },
        });
      } else {
        throw new Error('No Wikipedia results returned');
      }
    } catch (error: any) {
      console.log('❌ FAIL: Preservation test failed');
      console.log(`   Error: ${error.message}`);
      this.testResults.push({
        name: 'Test 4: Valid Wikipedia Response Parsing',
        passed: false,
        error: error.message,
      });
    }
  }

  /**
   * Test 5: combineAndRankResults preserves deduplication behavior
   */
  testValidDeduplication(): void {
    console.log('\n✅ Preservation Test 5: Valid Result Deduplication');
    console.log('Expected: Should deduplicate results by link');
    
    try {
      const resultsWithDupes = ValidInputGenerator.generateSearchResultsWithDuplicates();
      
      // Split into two arrays to test combining
      const duckResults = [resultsWithDupes[1]]; // Second result (DuckDuckGo)
      const wikiResults = [resultsWithDupes[0], resultsWithDupes[2]]; // First and third (Wikipedia)
      
      const combined = (this.engine as any).combineAndRankResults(duckResults, wikiResults);
      
      // Should have 2 results (duplicate removed)
      if (combined.length === 2) {
        console.log('✅ PASS: Deduplication working correctly');
        console.log(`   Combined results: ${combined.length} (expected 2)`);
        console.log(`   Links: ${combined.map((r: SearchResult) => r.link).join(', ')}`);
        
        this.testResults.push({
          name: 'Test 5: Valid Result Deduplication',
          passed: true,
          baseline: {
            deduplicatedCount: combined.length,
            uniqueLinks: new Set(combined.map((r: SearchResult) => r.link)).size,
          },
        });
      } else {
        throw new Error(`Expected 2 results after deduplication, got ${combined.length}`);
      }
    } catch (error: any) {
      console.log('❌ FAIL: Preservation test failed');
      console.log(`   Error: ${error.message}`);
      this.testResults.push({
        name: 'Test 5: Valid Result Deduplication',
        passed: false,
        error: error.message,
      });
    }
  }

  /**
   * Test 6: combineAndRankResults preserves domain boosting
   */
  testValidDomainBoosting(): void {
    console.log('\n✅ Preservation Test 6: Valid Domain Relevance Boosting');
    console.log('Expected: Should boost Wikipedia and trusted domains');
    
    try {
      const results = ValidInputGenerator.generateValidSearchResults();
      const combined = (this.engine as any).combineAndRankResults(results, []);
      
      // Wikipedia results should have boosted scores
      const wikiResults = combined.filter((r: SearchResult) => r.domain === 'wikipedia.org');
      
      if (wikiResults.length > 0) {
        const originalWikiScore = results.find((r) => r.domain === 'wikipedia.org')!.relevanceScore;
        const boostedWikiScore = wikiResults[0].relevanceScore;
        
        if (boostedWikiScore > originalWikiScore) {
          console.log('✅ PASS: Domain boosting working correctly');
          console.log(`   Original Wikipedia score: ${originalWikiScore}`);
          console.log(`   Boosted Wikipedia score: ${boostedWikiScore}`);
          
          this.testResults.push({
            name: 'Test 6: Valid Domain Relevance Boosting',
            passed: true,
            baseline: {
              wikipediaScoreBoosted: true,
              boostAmount: boostedWikiScore - originalWikiScore,
            },
          });
        } else {
          throw new Error('Wikipedia score not boosted');
        }
      } else {
        throw new Error('No Wikipedia results found');
      }
    } catch (error: any) {
      console.log('❌ FAIL: Preservation test failed');
      console.log(`   Error: ${error.message}`);
      this.testResults.push({
        name: 'Test 6: Valid Domain Relevance Boosting',
        passed: false,
        error: error.message,
      });
    }
  }

  /**
   * Test 7: combineAndRankResults preserves sorting by relevance
   */
  testValidRelevanceSorting(): void {
    console.log('\n✅ Preservation Test 7: Valid Relevance Score Sorting');
    console.log('Expected: Should sort results by relevance score (highest first)');
    
    try {
      const results = ValidInputGenerator.generateValidSearchResults();
      const combined = (this.engine as any).combineAndRankResults(results, []);
      
      // Check that results are sorted descending by relevanceScore
      let isSorted = true;
      for (let i = 1; i < combined.length; i++) {
        if (combined[i - 1].relevanceScore < combined[i].relevanceScore) {
          isSorted = false;
          break;
        }
      }
      
      if (isSorted) {
        console.log('✅ PASS: Results sorted by relevance correctly');
        console.log(`   Scores: ${combined.map((r: SearchResult) => r.relevanceScore).join(', ')}`);
        
        this.testResults.push({
          name: 'Test 7: Valid Relevance Score Sorting',
          passed: true,
          baseline: {
            isSortedDescending: true,
            topScore: combined[0].relevanceScore,
            bottomScore: combined[combined.length - 1].relevanceScore,
          },
        });
      } else {
        throw new Error('Results not sorted by relevance score');
      }
    } catch (error: any) {
      console.log('❌ FAIL: Preservation test failed');
      console.log(`   Error: ${error.message}`);
      this.testResults.push({
        name: 'Test 7: Valid Relevance Score Sorting',
        passed: false,
        error: error.message,
      });
    }
  }

  /**
   * Test 8: synthesizeInformation preserves key point extraction
   */
  testValidKeyPointExtraction(): void {
    console.log('\n✅ Preservation Test 8: Valid Key Point Extraction');
    console.log('Expected: Should extract key facts from snippets');
    
    try {
      const results = ValidInputGenerator.generateSearchResultsWithVariousSnippets();
      const synthesized = (this.engine as any).synthesizeInformation(results, 'machine learning');
      
      if (synthesized.keyPoints && synthesized.keyPoints.length > 0) {
        console.log('✅ PASS: Key points extracted correctly');
        console.log(`   Key points count: ${synthesized.keyPoints.length}`);
        console.log(`   First key point: ${synthesized.keyPoints[0].substring(0, 50)}...`);
        console.log(`   Confidence: ${synthesized.confidence}`);
        
        this.testResults.push({
          name: 'Test 8: Valid Key Point Extraction',
          passed: true,
          baseline: {
            keyPointsCount: synthesized.keyPoints.length,
            hasSummary: !!synthesized.summary,
            confidence: synthesized.confidence,
            summaryLength: synthesized.summary.length,
          },
        });
      } else {
        throw new Error('No key points extracted');
      }
    } catch (error: any) {
      console.log('❌ FAIL: Preservation test failed');
      console.log(`   Error: ${error.message}`);
      this.testResults.push({
        name: 'Test 8: Valid Key Point Extraction',
        passed: false,
        error: error.message,
      });
    }
  }

  /**
   * Test 9: synthesizeInformation preserves confidence calculation
   */
  testValidConfidenceCalculation(): void {
    console.log('\n✅ Preservation Test 9: Valid Confidence Calculation');
    console.log('Expected: Should calculate confidence based on result count and quality');
    
    try {
      const results = ValidInputGenerator.generateValidSearchResults();
      const synthesized = (this.engine as any).synthesizeInformation(results, 'machine learning');
      
      // Confidence should be between 0 and 1
      if (synthesized.confidence >= 0 && synthesized.confidence <= 1) {
        console.log('✅ PASS: Confidence calculated correctly');
        console.log(`   Confidence: ${synthesized.confidence}`);
        console.log(`   Based on ${results.length} results`);
        console.log(`   Top result relevance: ${results[0].relevanceScore}`);
        
        this.testResults.push({
          name: 'Test 9: Valid Confidence Calculation',
          passed: true,
          baseline: {
            confidence: synthesized.confidence,
            resultCount: results.length,
            topRelevance: results[0].relevanceScore,
            confidenceInRange: true,
          },
        });
      } else {
        throw new Error(`Confidence out of range: ${synthesized.confidence}`);
      }
    } catch (error: any) {
      console.log('❌ FAIL: Preservation test failed');
      console.log(`   Error: ${error.message}`);
      this.testResults.push({
        name: 'Test 9: Valid Confidence Calculation',
        passed: false,
        error: error.message,
      });
    }
  }

  /**
   * Test 10: createMainAnswer preserves "what is" question formatting
   */
  testValidWhatIsQuestionFormat(): void {
    console.log('\n✅ Preservation Test 10: Valid "What is" Question Format');
    console.log('Expected: Should format direct answer for "what is" questions');
    
    try {
      const results = ValidInputGenerator.generateValidSearchResults();
      const synthesized: any = ValidInputGenerator.generateValidSynthesizedInfo();
      
      const answer = (this.engine as any).createMainAnswer('what is machine learning', results, synthesized);
      
      if (answer.includes('Machine learning')) {
        console.log('✅ PASS: "What is" answer formatted correctly');
        console.log(`   Answer: ${answer.substring(0, 100)}...`);
        
        this.testResults.push({
          name: 'Test 10: Valid "What is" Question Format',
          passed: true,
          baseline: {
            hasDirectAnswer: true,
            includesTopSnippet: answer.includes(results[0].snippet.substring(0, 50)),
            includesSource: answer.includes('Source:'),
          },
        });
      } else {
        throw new Error('Answer does not include expected content');
      }
    } catch (error: any) {
      console.log('❌ FAIL: Preservation test failed');
      console.log(`   Error: ${error.message}`);
      this.testResults.push({
        name: 'Test 10: Valid "What is" Question Format',
        passed: false,
        error: error.message,
      });
    }
  }

  /**
   * Test 11: createMainAnswer preserves key points display
   */
  testValidKeyPointsDisplay(): void {
    console.log('\n✅ Preservation Test 11: Valid Key Points Display');
    console.log('Expected: Should display numbered key points in answer');
    
    try {
      const results = ValidInputGenerator.generateValidSearchResults();
      const synthesized: any = ValidInputGenerator.generateValidSynthesizedInfo();
      
      const answer = (this.engine as any).createMainAnswer('tell me about machine learning', results, synthesized);
      
      // Should include "Key points:" and numbered items
      if (answer.includes('Key points:') && answer.includes('1.') && answer.includes('2.')) {
        console.log('✅ PASS: Key points displayed correctly');
        console.log(`   Answer includes key points section`);
        
        this.testResults.push({
          name: 'Test 11: Valid Key Points Display',
          passed: true,
          baseline: {
            hasKeyPointsSection: true,
            hasNumberedItems: true,
            includesSynthesizedSummary: answer.includes(synthesized.summary.substring(0, 30)),
          },
        });
      } else {
        throw new Error('Key points not displayed correctly');
      }
    } catch (error: any) {
      console.log('❌ FAIL: Preservation test failed');
      console.log(`   Error: ${error.message}`);
      this.testResults.push({
        name: 'Test 11: Valid Key Points Display',
        passed: false,
        error: error.message,
      });
    }
  }

  /**
   * Test 12: generateRelatedQuestions preserves question generation patterns
   */
  testValidRelatedQuestions(): void {
    console.log('\n✅ Preservation Test 12: Valid Related Question Generation');
    console.log('Expected: Should generate contextual follow-up questions');
    
    try {
      const results = ValidInputGenerator.generateValidSearchResults();
      
      const questions = (this.engine as any).generateRelatedQuestions('what is machine learning', results);
      
      if (questions.length > 0) {
        console.log('✅ PASS: Related questions generated correctly');
        console.log(`   Questions count: ${questions.length}`);
        console.log(`   First question: ${questions[0]}`);
        
        this.testResults.push({
          name: 'Test 12: Valid Related Question Generation',
          passed: true,
          baseline: {
            questionsCount: questions.length,
            allAreStrings: questions.every((q: any) => typeof q === 'string'),
            hasQuestionMarks: questions.some((q: string) => q.includes('?')),
          },
        });
      } else {
        throw new Error('No related questions generated');
      }
    } catch (error: any) {
      console.log('❌ FAIL: Preservation test failed');
      console.log(`   Error: ${error.message}`);
      this.testResults.push({
        name: 'Test 12: Valid Related Question Generation',
        passed: false,
        error: error.message,
      });
    }
  }

  /**
   * Test 13: generateFollowUpSuggestions preserves suggestion generation
   */
  testValidFollowUpSuggestions(): void {
    console.log('\n✅ Preservation Test 13: Valid Follow-Up Suggestion Generation');
    console.log('Expected: Should generate relevant follow-up suggestions');
    
    try {
      const results = ValidInputGenerator.generateValidSearchResults();
      
      const suggestions = (this.engine as any).generateFollowUpSuggestions('machine learning', results);
      
      if (suggestions.length > 0) {
        console.log('✅ PASS: Follow-up suggestions generated correctly');
        console.log(`   Suggestions count: ${suggestions.length}`);
        console.log(`   First suggestion: ${suggestions[0]}`);
        
        this.testResults.push({
          name: 'Test 13: Valid Follow-Up Suggestion Generation',
          passed: true,
          baseline: {
            suggestionsCount: suggestions.length,
            allAreStrings: suggestions.every((s: any) => typeof s === 'string'),
            includesCommonSuggestions: suggestions.some((s: string) => 
              s.includes('details') || s.includes('sources') || s.includes('article')
            ),
          },
        });
      } else {
        throw new Error('No follow-up suggestions generated');
      }
    } catch (error: any) {
      console.log('❌ FAIL: Preservation test failed');
      console.log(`   Error: ${error.message}`);
      this.testResults.push({
        name: 'Test 13: Valid Follow-Up Suggestion Generation',
        passed: false,
        error: error.message,
      });
    }
  }

  /**
   * Test 14: createFallbackResponse preserves fallback with valid results
   */
  testValidFallbackResponse(): void {
    console.log('\n✅ Preservation Test 14: Valid Fallback Response Creation');
    console.log('Expected: Should create proper fallback with available results');
    
    try {
      const results = ValidInputGenerator.generateValidSearchResults();
      
      const response = (this.engine as any).createFallbackResponse('machine learning', results);
      
      if (response.mainAnswer && response.sources.length > 0) {
        console.log('✅ PASS: Fallback response created correctly');
        console.log(`   Main answer: ${response.mainAnswer.substring(0, 50)}...`);
        console.log(`   Sources count: ${response.sources.length}`);
        
        this.testResults.push({
          name: 'Test 14: Valid Fallback Response Creation',
          passed: true,
          baseline: {
            hasMainAnswer: true,
            sourcesCount: response.sources.length,
            mainAnswerIsTopSnippet: response.mainAnswer === results[0].snippet,
            hasSynthesizedInfo: !!response.synthesizedInfo,
            confidenceValue: response.synthesizedInfo.confidence,
          },
        });
      } else {
        throw new Error('Fallback response invalid structure');
      }
    } catch (error: any) {
      console.log('❌ FAIL: Preservation test failed');
      console.log(`   Error: ${error.message}`);
      this.testResults.push({
        name: 'Test 14: Valid Fallback Response Creation',
        passed: false,
        error: error.message,
      });
    }
  }

  /**
   * Run all preservation tests
   */
  async runAllTests(): Promise<void> {
    console.log('═══════════════════════════════════════════════════════');
    console.log('🧪 PRESERVATION PROPERTY TEST SUITE');
    console.log('Running on UNFIXED code to establish baseline behavior');
    console.log('═══════════════════════════════════════════════════════');

    await this.testValidDuckDuckGoAbstractParsing();
    await this.testValidRelatedTopicsParsing();
    await this.testValidInfoboxParsing();
    await this.testValidWikipediaResponseParsing();
    this.testValidDeduplication();
    this.testValidDomainBoosting();
    this.testValidRelevanceSorting();
    this.testValidKeyPointExtraction();
    this.testValidConfidenceCalculation();
    this.testValidWhatIsQuestionFormat();
    this.testValidKeyPointsDisplay();
    this.testValidRelatedQuestions();
    this.testValidFollowUpSuggestions();
    this.testValidFallbackResponse();

    this.printSummary();
  }

  /**
   * Print test summary
   */
  private printSummary(): void {
    console.log('\n═══════════════════════════════════════════════════════');
    console.log('📊 PRESERVATION TEST SUMMARY');
    console.log('═══════════════════════════════════════════════════════\n');

    const passed = this.testResults.filter((r) => r.passed).length;
    const failed = this.testResults.filter((r) => !r.passed).length;
    const total = this.testResults.length;

    console.log(`Total Tests: ${total}`);
    console.log(`✅ Passed: ${passed}`);
    console.log(`❌ Failed: ${failed}`);
    console.log(`Success Rate: ${((passed / total) * 100).toFixed(1)}%\n`);

    if (failed > 0) {
      console.log('Failed Tests:');
      this.testResults
        .filter((r) => !r.passed)
        .forEach((r) => {
          console.log(`  ❌ ${r.name}`);
          console.log(`     Error: ${r.error}`);
        });
    } else {
      console.log('✅ All preservation tests PASSED!');
      console.log('✅ Baseline behavior captured successfully');
      console.log('✅ Ready to implement fixes while preserving this behavior');
    }

    console.log('\n═══════════════════════════════════════════════════════');
    
    // Export baseline data for future comparison
    console.log('\n📋 Baseline Behavior Data:');
    console.log(JSON.stringify(
      this.testResults
        .filter((r) => r.passed && r.baseline)
        .reduce((acc, r) => ({ ...acc, [r.name]: r.baseline }), {}),
      null,
      2
    ));
  }
}

/**
 * Main test execution
 */
async function main() {
  const suite = new PreservationTestSuite();
  await suite.runAllTests();
}

// Run tests
main().catch(console.error);
