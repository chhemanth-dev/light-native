/**
 * Bug Condition Exploration Test - Web Search Array Operations Crash Fix
 * 
 * **CRITICAL**: This test MUST FAIL on unfixed code - failure confirms the bug exists
 * 
 * This test explores the bug condition where array methods (.slice(), .forEach(), .map(),
 * .filter(), .sort()) are called on undefined or null values throughout the web search flow.
 * 
 * The test encodes the EXPECTED BEHAVIOR (safe array operations with defensive checks).
 * When run on UNFIXED code, it will FAIL with TypeError, confirming the bug exists.
 * When run on FIXED code, it will PASS, confirming the fix works correctly.
 * 
 * **Validates: Requirements 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8**
 * **Property 1: Bug Condition - Safe Array Operations**
 */

import { LightWebSearchEngine, SearchResult, EnhancedSearchResponse } from '../light-web-search-engine';

/**
 * Property-Based Test Generator for Array Operation Crashes
 * Generates various combinations of undefined/null values to trigger crashes
 */
class BugConditionGenerator {
  /**
   * Generate DuckDuckGo API response with undefined RelatedTopics
   * Tests Change 1: topic.Topics check
   */
  static generateUndefinedRelatedTopics(): any {
    return {
      Abstract: 'Test abstract',
      Heading: 'Test heading',
      AbstractURL: 'https://example.com',
      RelatedTopics: undefined, // BUG CONDITION: calling .slice() on undefined
    };
  }

  /**
   * Generate DuckDuckGo API response with RelatedTopics containing undefined nested Topics
   * Tests Change 1: topic.Topics.slice() crash
   */
  static generateUndefinedNestedTopics(): any {
    return {
      Abstract: 'Test abstract',
      RelatedTopics: [
        {
          Text: 'Topic 1',
          FirstURL: 'https://example.com/1',
          Topics: undefined, // BUG CONDITION: calling .slice() on undefined nested array
        },
      ],
    };
  }

  /**
   * Generate DuckDuckGo API response with undefined Infobox.content
   * Tests Change 2: Infobox.content.map() crash
   */
  static generateUndefinedInfoboxContent(): any {
    return {
      Abstract: 'Test abstract',
      Heading: 'Test heading',
      AbstractURL: 'https://example.com',
      Infobox: {
        content: undefined, // BUG CONDITION: calling .map() on undefined
      },
    };
  }

  /**
   * Generate Wikipedia API response with null arrays
   * Tests Change 3: data[1], data[2], data[3] array validation
   */
  static generateNullWikipediaArrays(): any {
    return [
      'query',
      null, // BUG CONDITION: assuming this is an array for iteration
      null,
      null,
    ];
  }

  /**
   * Generate Wikipedia API response with undefined arrays
   * Tests Change 3: data[1], data[2], data[3] array validation
   */
  static generateUndefinedWikipediaArrays(): any {
    return [
      'query',
      undefined, // BUG CONDITION: assuming this is an array
      undefined,
      undefined,
    ];
  }

  /**
   * Generate undefined parameters for combineAndRankResults
   * Tests Change 4: spread operator on undefined arrays
   */
  static generateUndefinedCombineParams(): { duck: any; wiki: any } {
    return {
      duck: undefined, // BUG CONDITION: spreading undefined array
      wiki: undefined,
    };
  }

  /**
   * Generate SearchResult array with missing link property
   * Tests Change 5: result.link comparison in filter
   */
  static generateResultsWithMissingLink(): SearchResult[] {
    return [
      {
        title: 'Result 1',
        snippet: 'Snippet 1',
        link: undefined as any, // BUG CONDITION: comparing undefined links
        source: 'test',
        relevanceScore: 0.9,
        domain: 'example.com',
      },
      {
        title: 'Result 2',
        snippet: 'Snippet 2',
        link: undefined as any,
        source: 'test',
        relevanceScore: 0.8,
        domain: 'example.com',
      },
    ];
  }

  /**
   * Generate SearchResult array with missing domain property
   * Tests Change 6: result.domain.includes() crash
   */
  static generateResultsWithMissingDomain(): SearchResult[] {
    return [
      {
        title: 'Result 1',
        snippet: 'Snippet 1',
        link: 'https://example.com',
        source: 'test',
        relevanceScore: 0.9,
        domain: undefined as any, // BUG CONDITION: calling .includes() on undefined
      },
    ];
  }

  /**
   * Generate undefined results for synthesizeInformation
   * Tests Change 8: results.length access on undefined
   */
  static generateUndefinedSynthesizeResults(): any {
    return undefined; // BUG CONDITION: calling .length on undefined
  }

  /**
   * Generate SearchResult with missing snippet
   * Tests Change 10: result.snippet.split() crash
   */
  static generateResultsWithMissingSnippet(): SearchResult[] {
    return [
      {
        title: 'Result 1',
        snippet: undefined as any, // BUG CONDITION: calling .split() on undefined
        link: 'https://example.com',
        source: 'test',
        relevanceScore: 0.9,
        domain: 'example.com',
      },
    ];
  }

  /**
   * Generate synthesized info with undefined keyPoints
   * Tests Change 14: keyPoints.slice() crash in createMainAnswer
   */
  static generateSynthesizedWithUndefinedKeyPoints(): any {
    return {
      keyPoints: undefined, // BUG CONDITION: calling .slice() on undefined
      summary: 'Test summary',
      confidence: 0.9,
    };
  }

  /**
   * Generate undefined results for generateRelatedQuestions
   * Tests Change 15: results.slice() crash
   */
  static generateUndefinedRelatedQuestionResults(): any {
    return undefined; // BUG CONDITION: calling .slice() on undefined
  }

  /**
   * Generate undefined results for generateFollowUpSuggestions
   * Tests Change 18, 19: results.length and results.some() crash
   */
  static generateUndefinedFollowUpResults(): any {
    return undefined; // BUG CONDITION: calling .length and .some() on undefined
  }

  /**
   * Generate undefined results for createFallbackResponse
   * Tests Change 21: results.length and results[0] crash
   */
  static generateUndefinedFallbackResults(): any {
    return undefined; // BUG CONDITION: calling .length on undefined
  }

  /**
   * Generate SearchResult with undefined snippet for fallback
   * Tests Change 22: mainResult.snippet undefined access
   */
  static generateFallbackResultWithUndefinedSnippet(): SearchResult[] {
    return [
      {
        title: 'Result 1',
        snippet: undefined as any, // BUG CONDITION: undefined snippet in fallback
        link: 'https://example.com',
        source: 'test',
        relevanceScore: 0.9,
        domain: 'example.com',
      },
    ];
  }
}

/**
 * Test Suite: Bug Condition Exploration for Array Operations
 * 
 * **EXPECTED OUTCOME ON UNFIXED CODE**: All tests FAIL with TypeError
 * **EXPECTED OUTCOME ON FIXED CODE**: All tests PASS
 */
class WebSearchArrayCrashTests {
  private testResults: Array<{ name: string; passed: boolean; error?: string; counterexample?: string }> = [];
  private engine: LightWebSearchEngine;

  constructor() {
    this.engine = new LightWebSearchEngine();
  }

  /**
   * Test 1: searchDuckDuckGo with undefined RelatedTopics
   * Bug Condition: data.RelatedTopics.slice() on undefined
   * Expected: Should handle gracefully with empty array fallback
   */
  async testUndefinedRelatedTopics(): Promise<void> {
    console.log('\n🧪 Test 1: Undefined RelatedTopics (Change 1)');
    console.log('Expected: Should NOT throw TypeError when RelatedTopics is undefined');
    
    try {
      // Mock fetch to return undefined RelatedTopics
      const mockData = BugConditionGenerator.generateUndefinedRelatedTopics();
      global.fetch = (() => Promise.resolve({
        ok: true,
        status: 200,
        json: async () => mockData,
      })) as any;

      // This will crash on UNFIXED code when trying to call .slice() on undefined RelatedTopics
      const results = await (this.engine as any).searchDuckDuckGo('test query');
      
      // Expected behavior: should return results without crashing
      if (Array.isArray(results)) {
        console.log('✅ PASS: Handled undefined RelatedTopics gracefully');
        console.log(`   Results: ${results.length} items`);
        this.testResults.push({ name: 'Test 1: Undefined RelatedTopics', passed: true });
      } else {
        throw new Error('Results should be an array');
      }
    } catch (error: any) {
      console.log('❌ FAIL: TypeError thrown (bug exists in unfixed code)');
      console.log(`   Error: ${error.message}`);
      console.log(`   Counterexample: data.RelatedTopics = undefined, calling .slice() causes crash`);
      this.testResults.push({
        name: 'Test 1: Undefined RelatedTopics',
        passed: false,
        error: error.message,
        counterexample: 'data.RelatedTopics = undefined → data.RelatedTopics.slice(0, 5) crashes',
      });
    }
  }

  /**
   * Test 2: searchDuckDuckGo with undefined nested Topics
   * Bug Condition: topic.Topics.slice() on undefined
   * Expected: Should skip undefined nested topics
   */
  async testUndefinedNestedTopics(): Promise<void> {
    console.log('\n🧪 Test 2: Undefined Nested Topics (Change 1)');
    console.log('Expected: Should NOT throw TypeError when nested Topics is undefined');
    
    try {
      const mockData = BugConditionGenerator.generateUndefinedNestedTopics();
      global.fetch = (() => Promise.resolve({
        ok: true,
        status: 200,
        json: async () => mockData,
      })) as any;

      // This will crash on UNFIXED code: topic.Topics.slice(0, 2)
      const results = await (this.engine as any).searchDuckDuckGo('test query');
      
      if (Array.isArray(results)) {
        console.log('✅ PASS: Handled undefined nested Topics gracefully');
        this.testResults.push({ name: 'Test 2: Undefined Nested Topics', passed: true });
      } else {
        throw new Error('Results should be an array');
      }
    } catch (error: any) {
      console.log('❌ FAIL: TypeError thrown (bug exists in unfixed code)');
      console.log(`   Error: ${error.message}`);
      console.log(`   Counterexample: topic.Topics = undefined → topic.Topics.slice(0, 2) crashes`);
      this.testResults.push({
        name: 'Test 2: Undefined Nested Topics',
        passed: false,
        error: error.message,
        counterexample: 'topic.Topics = undefined → topic.Topics.slice(0, 2) crashes',
      });
    }
  }

  /**
   * Test 3: searchDuckDuckGo with undefined Infobox.content
   * Bug Condition: data.Infobox.content.map() on undefined
   * Expected: Should skip undefined Infobox content
   */
  async testUndefinedInfoboxContent(): Promise<void> {
    console.log('\n🧪 Test 3: Undefined Infobox Content (Change 2)');
    console.log('Expected: Should NOT throw TypeError when Infobox.content is undefined');
    
    try {
      const mockData = BugConditionGenerator.generateUndefinedInfoboxContent();
      global.fetch = (() => Promise.resolve({
        ok: true,
        status: 200,
        json: async () => mockData,
      })) as any;

      // This will crash on UNFIXED code: data.Infobox.content.map()
      const results = await (this.engine as any).searchDuckDuckGo('test query');
      
      if (Array.isArray(results)) {
        console.log('✅ PASS: Handled undefined Infobox.content gracefully');
        this.testResults.push({ name: 'Test 3: Undefined Infobox Content', passed: true });
      } else {
        throw new Error('Results should be an array');
      }
    } catch (error: any) {
      console.log('❌ FAIL: TypeError thrown (bug exists in unfixed code)');
      console.log(`   Error: ${error.message}`);
      console.log(`   Counterexample: data.Infobox.content = undefined → .map() crashes`);
      this.testResults.push({
        name: 'Test 3: Undefined Infobox Content',
        passed: false,
        error: error.message,
        counterexample: 'data.Infobox.content = undefined → data.Infobox.content.map() crashes',
      });
    }
  }

  /**
   * Test 4: searchWikipedia with null arrays
   * Bug Condition: Assuming data[1], data[2], data[3] are arrays but they're null
   * Expected: Should validate arrays before iteration
   */
  async testNullWikipediaArrays(): Promise<void> {
    console.log('\n🧪 Test 4: Null Wikipedia Arrays (Change 3)');
    console.log('Expected: Should NOT throw TypeError when Wikipedia response arrays are null');
    
    try {
      const mockData = BugConditionGenerator.generateNullWikipediaArrays();
      global.fetch = (() => Promise.resolve({
        ok: true,
        status: 200,
        json: async () => mockData,
      })) as any;

      // This will crash on UNFIXED code when iterating over null arrays
      const results = await (this.engine as any).searchWikipedia('test query');
      
      if (Array.isArray(results)) {
        console.log('✅ PASS: Handled null Wikipedia arrays gracefully');
        console.log(`   Results: ${results.length} items (should be 0)`);
        this.testResults.push({ name: 'Test 4: Null Wikipedia Arrays', passed: true });
      } else {
        throw new Error('Results should be an array');
      }
    } catch (error: any) {
      console.log('❌ FAIL: TypeError thrown (bug exists in unfixed code)');
      console.log(`   Error: ${error.message}`);
      console.log(`   Counterexample: data[1] = null → iterating over null crashes`);
      this.testResults.push({
        name: 'Test 4: Null Wikipedia Arrays',
        passed: false,
        error: error.message,
        counterexample: 'data = [query, null, null, null] → for (let i = 0; i < titles.length; i++) crashes',
      });
    }
  }

  /**
   * Test 5: combineAndRankResults with undefined parameters
   * Bug Condition: [...undefined, ...undefined] spread operator crashes
   * Expected: Should use empty array fallbacks
   */
  testUndefinedCombineParams(): void {
    console.log('\n🧪 Test 5: Undefined combineAndRankResults Params (Change 4)');
    console.log('Expected: Should NOT throw TypeError when spreading undefined arrays');
    
    try {
      const { duck, wiki } = BugConditionGenerator.generateUndefinedCombineParams();
      
      // This will crash on UNFIXED code: [...undefined, ...undefined]
      const results = (this.engine as any).combineAndRankResults(duck, wiki);
      
      if (Array.isArray(results)) {
        console.log('✅ PASS: Handled undefined arrays with spread operator');
        console.log(`   Results: ${results.length} items (should be 0)`);
        this.testResults.push({ name: 'Test 5: Undefined Combine Params', passed: true });
      } else {
        throw new Error('Results should be an array');
      }
    } catch (error: any) {
      console.log('❌ FAIL: TypeError thrown (bug exists in unfixed code)');
      console.log(`   Error: ${error.message}`);
      console.log(`   Counterexample: combineAndRankResults(undefined, undefined) → [...undefined, ...undefined] crashes`);
      this.testResults.push({
        name: 'Test 5: Undefined Combine Params',
        passed: false,
        error: error.message,
        counterexample: '[...undefined, ...undefined] crashes with TypeError',
      });
    }
  }

  /**
   * Test 6: combineAndRankResults with missing link property
   * Bug Condition: result.link is undefined in filter comparison
   * Expected: Should treat undefined links as empty strings
   */
  testMissingLinkProperty(): void {
    console.log('\n🧪 Test 6: Missing Link Property (Change 5)');
    console.log('Expected: Should NOT throw TypeError when result.link is undefined');
    
    try {
      const results = BugConditionGenerator.generateResultsWithMissingLink();
      
      // This will crash on UNFIXED code when comparing undefined links
      const combined = (this.engine as any).combineAndRankResults(results, []);
      
      if (Array.isArray(combined)) {
        console.log('✅ PASS: Handled undefined link properties in filter');
        console.log(`   Results: ${combined.length} items`);
        this.testResults.push({ name: 'Test 6: Missing Link Property', passed: true });
      } else {
        throw new Error('Results should be an array');
      }
    } catch (error: any) {
      console.log('❌ FAIL: TypeError thrown (bug exists in unfixed code)');
      console.log(`   Error: ${error.message}`);
      console.log(`   Counterexample: result.link = undefined → comparison crashes`);
      this.testResults.push({
        name: 'Test 6: Missing Link Property',
        passed: false,
        error: error.message,
        counterexample: 'result.link = undefined → r.link === result.link comparison crashes',
      });
    }
  }

  /**
   * Test 7: combineAndRankResults with missing domain property
   * Bug Condition: result.domain.includes() on undefined
   * Expected: Should check domain exists before calling .includes()
   */
  testMissingDomainProperty(): void {
    console.log('\n🧪 Test 7: Missing Domain Property (Change 6)');
    console.log('Expected: Should NOT throw TypeError when result.domain is undefined');
    
    try {
      const results = BugConditionGenerator.generateResultsWithMissingDomain();
      
      // This will crash on UNFIXED code: result.domain.includes()
      const combined = (this.engine as any).combineAndRankResults(results, []);
      
      if (Array.isArray(combined)) {
        console.log('✅ PASS: Handled undefined domain property');
        this.testResults.push({ name: 'Test 7: Missing Domain Property', passed: true });
      } else {
        throw new Error('Results should be an array');
      }
    } catch (error: any) {
      console.log('❌ FAIL: TypeError thrown (bug exists in unfixed code)');
      console.log(`   Error: ${error.message}`);
      console.log(`   Counterexample: result.domain = undefined → result.domain.includes() crashes`);
      this.testResults.push({
        name: 'Test 7: Missing Domain Property',
        passed: false,
        error: error.message,
        counterexample: 'result.domain = undefined → result.domain.includes("wikipedia") crashes',
      });
    }
  }

  /**
   * Test 8: synthesizeInformation with undefined results
   * Bug Condition: results.length on undefined
   * Expected: Should check results is array before accessing .length
   */
  testUndefinedSynthesizeResults(): void {
    console.log('\n🧪 Test 8: Undefined synthesizeInformation Results (Change 8)');
    console.log('Expected: Should NOT throw TypeError when results is undefined');
    
    try {
      const results = BugConditionGenerator.generateUndefinedSynthesizeResults();
      
      // This will crash on UNFIXED code: results.length
      const synthesized = (this.engine as any).synthesizeInformation(results, 'test query');
      
      if (synthesized && typeof synthesized.confidence === 'number') {
        console.log('✅ PASS: Handled undefined results array');
        console.log(`   Confidence: ${synthesized.confidence} (fallback)`);
        this.testResults.push({ name: 'Test 8: Undefined Synthesize Results', passed: true });
      } else {
        throw new Error('Synthesized info should have valid structure');
      }
    } catch (error: any) {
      console.log('❌ FAIL: TypeError thrown (bug exists in unfixed code)');
      console.log(`   Error: ${error.message}`);
      console.log(`   Counterexample: synthesizeInformation(undefined, 'query') → results.length crashes`);
      this.testResults.push({
        name: 'Test 8: Undefined Synthesize Results',
        passed: false,
        error: error.message,
        counterexample: 'results = undefined → results.length crashes',
      });
    }
  }

  /**
   * Test 9: synthesizeInformation with missing snippet
   * Bug Condition: result.snippet.split() on undefined
   * Expected: Should check snippet exists before calling .split()
   */
  testMissingSnippet(): void {
    console.log('\n🧪 Test 9: Missing Snippet (Change 10)');
    console.log('Expected: Should NOT throw TypeError when result.snippet is undefined');
    
    try {
      const results = BugConditionGenerator.generateResultsWithMissingSnippet();
      
      // This will crash on UNFIXED code: result.snippet.split()
      const synthesized = (this.engine as any).synthesizeInformation(results, 'test query');
      
      if (synthesized && Array.isArray(synthesized.keyPoints)) {
        console.log('✅ PASS: Handled undefined snippet');
        this.testResults.push({ name: 'Test 9: Missing Snippet', passed: true });
      } else {
        throw new Error('Synthesized info should have keyPoints array');
      }
    } catch (error: any) {
      console.log('❌ FAIL: TypeError thrown (bug exists in unfixed code)');
      console.log(`   Error: ${error.message}`);
      console.log(`   Counterexample: result.snippet = undefined → result.snippet.split() crashes`);
      this.testResults.push({
        name: 'Test 9: Missing Snippet',
        passed: false,
        error: error.message,
        counterexample: 'result.snippet = undefined → result.snippet.split(/[.!?]/) crashes',
      });
    }
  }

  /**
   * Test 10: createMainAnswer with undefined results
   * Bug Condition: results.length on undefined
   * Expected: Should check results is array before accessing .length
   */
  testUndefinedMainAnswerResults(): void {
    console.log('\n🧪 Test 10: Undefined createMainAnswer Results (Change 13)');
    console.log('Expected: Should NOT throw TypeError when results is undefined');
    
    try {
      const results = undefined as any;
      const synthesized = { keyPoints: [], summary: 'test', confidence: 0.5 };
      
      // This will crash on UNFIXED code: results.length
      const answer = (this.engine as any).createMainAnswer('test query', results, synthesized);
      
      if (typeof answer === 'string') {
        console.log('✅ PASS: Handled undefined results');
        console.log(`   Answer: ${answer.substring(0, 50)}...`);
        this.testResults.push({ name: 'Test 10: Undefined Main Answer Results', passed: true });
      } else {
        throw new Error('Answer should be a string');
      }
    } catch (error: any) {
      console.log('❌ FAIL: TypeError thrown (bug exists in unfixed code)');
      console.log(`   Error: ${error.message}`);
      console.log(`   Counterexample: createMainAnswer('query', undefined, synthesized) → results.length crashes`);
      this.testResults.push({
        name: 'Test 10: Undefined Main Answer Results',
        passed: false,
        error: error.message,
        counterexample: 'results = undefined → results.length crashes',
      });
    }
  }

  /**
   * Test 11: createMainAnswer with undefined keyPoints
   * Bug Condition: keyPoints.slice() on undefined
   * Expected: Should check keyPoints is array before calling .slice()
   */
  testUndefinedKeyPoints(): void {
    console.log('\n🧪 Test 11: Undefined KeyPoints (Change 14)');
    console.log('Expected: Should NOT throw TypeError when keyPoints is undefined');
    
    try {
      const results: SearchResult[] = [{
        title: 'Test',
        snippet: 'Test snippet',
        link: 'https://example.com',
        source: 'test',
        relevanceScore: 0.9,
        domain: 'example.com',
      }];
      const synthesized = BugConditionGenerator.generateSynthesizedWithUndefinedKeyPoints();
      
      // This will crash on UNFIXED code: keyPoints.slice()
      const answer = (this.engine as any).createMainAnswer('test query', results, synthesized);
      
      if (typeof answer === 'string') {
        console.log('✅ PASS: Handled undefined keyPoints');
        this.testResults.push({ name: 'Test 11: Undefined KeyPoints', passed: true });
      } else {
        throw new Error('Answer should be a string');
      }
    } catch (error: any) {
      console.log('❌ FAIL: TypeError thrown (bug exists in unfixed code)');
      console.log(`   Error: ${error.message}`);
      console.log(`   Counterexample: synthesized.keyPoints = undefined → keyPoints.slice() crashes`);
      this.testResults.push({
        name: 'Test 11: Undefined KeyPoints',
        passed: false,
        error: error.message,
        counterexample: 'synthesized.keyPoints = undefined → synthesized.keyPoints.slice(0, 3).forEach() crashes',
      });
    }
  }

  /**
   * Test 12: generateRelatedQuestions with undefined results
   * Bug Condition: results.slice() on undefined
   * Expected: Should use empty array fallback
   */
  testUndefinedRelatedQuestionResults(): void {
    console.log('\n🧪 Test 12: Undefined Related Question Results (Change 15)');
    console.log('Expected: Should NOT throw TypeError when results is undefined');
    
    try {
      const results = BugConditionGenerator.generateUndefinedRelatedQuestionResults();
      
      // This will crash on UNFIXED code: results.slice()
      const questions = (this.engine as any).generateRelatedQuestions('test query', results);
      
      if (Array.isArray(questions)) {
        console.log('✅ PASS: Handled undefined results');
        console.log(`   Questions: ${questions.length} items`);
        this.testResults.push({ name: 'Test 12: Undefined Related Question Results', passed: true });
      } else {
        throw new Error('Questions should be an array');
      }
    } catch (error: any) {
      console.log('❌ FAIL: TypeError thrown (bug exists in unfixed code)');
      console.log(`   Error: ${error.message}`);
      console.log(`   Counterexample: generateRelatedQuestions('query', undefined) → results.slice() crashes`);
      this.testResults.push({
        name: 'Test 12: Undefined Related Question Results',
        passed: false,
        error: error.message,
        counterexample: 'results = undefined → results.slice(0, 3) crashes',
      });
    }
  }

  /**
   * Test 13: generateFollowUpSuggestions with undefined results
   * Bug Condition: results.length and results.some() on undefined
   * Expected: Should check results is array before array operations
   */
  testUndefinedFollowUpResults(): void {
    console.log('\n🧪 Test 13: Undefined Follow-Up Results (Changes 18, 19)');
    console.log('Expected: Should NOT throw TypeError when results is undefined');
    
    try {
      const results = BugConditionGenerator.generateUndefinedFollowUpResults();
      
      // This will crash on UNFIXED code: results.length, results.some()
      const suggestions = (this.engine as any).generateFollowUpSuggestions('test query', results);
      
      if (Array.isArray(suggestions)) {
        console.log('✅ PASS: Handled undefined results');
        console.log(`   Suggestions: ${suggestions.length} items`);
        this.testResults.push({ name: 'Test 13: Undefined Follow-Up Results', passed: true });
      } else {
        throw new Error('Suggestions should be an array');
      }
    } catch (error: any) {
      console.log('❌ FAIL: TypeError thrown (bug exists in unfixed code)');
      console.log(`   Error: ${error.message}`);
      console.log(`   Counterexample: generateFollowUpSuggestions('query', undefined) → results.length or results.some() crashes`);
      this.testResults.push({
        name: 'Test 13: Undefined Follow-Up Results',
        passed: false,
        error: error.message,
        counterexample: 'results = undefined → results.length or results.some() crashes',
      });
    }
  }

  /**
   * Test 14: createFallbackResponse with undefined results
   * Bug Condition: results.length on undefined
   * Expected: Should check results is array before accessing .length
   */
  testUndefinedFallbackResults(): void {
    console.log('\n🧪 Test 14: Undefined Fallback Results (Change 21)');
    console.log('Expected: Should NOT throw TypeError when results is undefined');
    
    try {
      const results = BugConditionGenerator.generateUndefinedFallbackResults();
      
      // This will crash on UNFIXED code: results.length
      const response = (this.engine as any).createFallbackResponse('test query', results);
      
      if (response && response.mainAnswer && Array.isArray(response.sources)) {
        console.log('✅ PASS: Handled undefined results');
        console.log(`   Main answer: ${response.mainAnswer.substring(0, 50)}...`);
        this.testResults.push({ name: 'Test 14: Undefined Fallback Results', passed: true });
      } else {
        throw new Error('Fallback response should have valid structure');
      }
    } catch (error: any) {
      console.log('❌ FAIL: TypeError thrown (bug exists in unfixed code)');
      console.log(`   Error: ${error.message}`);
      console.log(`   Counterexample: createFallbackResponse('query', undefined) → results.length crashes`);
      this.testResults.push({
        name: 'Test 14: Undefined Fallback Results',
        passed: false,
        error: error.message,
        counterexample: 'results = undefined → results.length crashes',
      });
    }
  }

  /**
   * Test 15: createFallbackResponse with undefined snippet
   * Bug Condition: mainResult.snippet is undefined
   * Expected: Should use fallback string when snippet is undefined
   */
  testFallbackUndefinedSnippet(): void {
    console.log('\n🧪 Test 15: Undefined Snippet in Fallback (Change 22)');
    console.log('Expected: Should use fallback string when snippet is undefined');
    
    try {
      const results = BugConditionGenerator.generateFallbackResultWithUndefinedSnippet();
      
      // This will crash on UNFIXED code when accessing undefined snippet
      const response = (this.engine as any).createFallbackResponse('test query', results);
      
      if (response && response.mainAnswer && response.synthesizedInfo) {
        console.log('✅ PASS: Handled undefined snippet with fallback');
        console.log(`   Main answer: ${response.mainAnswer}`);
        this.testResults.push({ name: 'Test 15: Undefined Snippet in Fallback', passed: true });
      } else {
        throw new Error('Fallback response should have valid structure');
      }
    } catch (error: any) {
      console.log('❌ FAIL: TypeError thrown (bug exists in unfixed code)');
      console.log(`   Error: ${error.message}`);
      console.log(`   Counterexample: mainResult.snippet = undefined → accessing undefined crashes`);
      this.testResults.push({
        name: 'Test 15: Undefined Snippet in Fallback',
        passed: false,
        error: error.message,
        counterexample: 'mainResult.snippet = undefined → response creation crashes',
      });
    }
  }

  /**
   * Run all tests and generate report
   */
  async runAll(): Promise<void> {
    console.log('='.repeat(80));
    console.log('🔬 BUG CONDITION EXPLORATION TEST SUITE');
    console.log('Property 1: Bug Condition - Safe Array Operations');
    console.log('='.repeat(80));
    console.log('');
    console.log('⚠️  CRITICAL: These tests encode the EXPECTED BEHAVIOR');
    console.log('⚠️  On UNFIXED code: Tests will FAIL (this proves bug exists)');
    console.log('⚠️  On FIXED code: Tests will PASS (this confirms fix works)');
    console.log('');

    // Run all tests
    await this.testUndefinedRelatedTopics();
    await this.testUndefinedNestedTopics();
    await this.testUndefinedInfoboxContent();
    await this.testNullWikipediaArrays();
    this.testUndefinedCombineParams();
    this.testMissingLinkProperty();
    this.testMissingDomainProperty();
    this.testUndefinedSynthesizeResults();
    this.testMissingSnippet();
    this.testUndefinedMainAnswerResults();
    this.testUndefinedKeyPoints();
    this.testUndefinedRelatedQuestionResults();
    this.testUndefinedFollowUpResults();
    this.testUndefinedFallbackResults();
    this.testFallbackUndefinedSnippet();

    this.printSummary();
  }

  /**
   * Print test summary with counterexamples
   */
  printSummary(): void {
    console.log('\n' + '='.repeat(80));
    console.log('📊 TEST SUMMARY');
    console.log('='.repeat(80));

    const passed = this.testResults.filter(r => r.passed).length;
    const failed = this.testResults.filter(r => !r.passed).length;
    const total = this.testResults.length;

    console.log(`\nTotal: ${total} | Passed: ${passed} | Failed: ${failed}`);
    console.log('');

    if (failed > 0) {
      console.log('❌ COUNTEREXAMPLES FOUND (Bug Exists):');
      console.log('');
      this.testResults.filter(r => !r.passed).forEach((result, index) => {
        console.log(`${index + 1}. ${result.name}`);
        console.log(`   Error: ${result.error}`);
        console.log(`   Counterexample: ${result.counterexample}`);
        console.log('');
      });
      console.log('✅ Expected outcome: Tests FAIL on unfixed code (bug confirmed)');
      console.log('💡 Next step: Implement the fix, then re-run to verify tests pass');
    } else {
      console.log('✅ ALL TESTS PASSED');
      console.log('✅ Expected outcome: Tests pass on fixed code (bug is resolved)');
      console.log('💡 Safe array operations are working correctly');
    }

    console.log('\n' + '='.repeat(80));

    // For Jest compatibility - fail the test if any counterexamples found
    if (failed > 0) {
      throw new Error(`${failed} bug condition tests failed - this confirms the bug exists (expected on unfixed code)`);
    }
  }
}

// Run the test suite
const testSuite = new WebSearchArrayCrashTests();
testSuite.runAll().catch(error => {
  console.error('Test execution error:', error);
  process.exit(1);
});

// Export for use in other test runners if needed
export { WebSearchArrayCrashTests, BugConditionGenerator };
