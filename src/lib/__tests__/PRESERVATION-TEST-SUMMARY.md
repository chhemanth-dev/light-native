# Preservation Property Tests - Web Search Summary

## Test Execution Date
Executed on UNFIXED code to establish baseline behavior that must be preserved after implementing the fix.

## Test Results
✅ **ALL 20 TESTS PASSED** on unfixed code

This confirms the baseline behavior is correctly captured and must be preserved after implementing the exponential backoff and circuit breaker fixes.

## Tests Coverage

### 1. SearXNG HTTP 200 Result Parsing (Requirement 3.1)
- ✅ Parse valid SearXNG response with results array (title, snippet, url, engine, domain, relevanceScore)
- ✅ Handle missing optional fields gracefully (content, engine)
- ✅ Extract domain correctly from various URL formats (www removal, subdomains, ports)
- ✅ Process multiple results maintaining order (limit to 10 as per MAX_RESULTS)

**Key Findings:**
- SearXNG responses are parsed into SearchResult objects with 6 required fields
- Missing `content` field falls back to title for snippet
- Missing `engine` field uses fallback value
- Domain extraction removes "www." prefix automatically
- Results are limited to 10 items (first 10 from API response)

### 2. Wikipedia 4-Element Array Parsing (Requirement 3.2)
- ✅ Parse valid Wikipedia [query, titles[], descriptions[], urls[]] format
- ✅ Handle mismatched array lengths gracefully (use Math.min)
- ✅ Handle empty Wikipedia response arrays

**Key Findings:**
- Wikipedia API returns [query, titles, descriptions, urls] array format
- Math.min is used to handle mismatched array lengths safely
- All Wikipedia results get:
  - `source: 'Wikipedia'`
  - `domain: 'wikipedia.org'`
  - `relevanceScore: 0.95` (high trust score)

### 3. combineAndRankResults Relevance-Based Ranking (Requirement 3.3)
- ✅ Deduplicate results by URL correctly (remove exact URL matches)
- ✅ Boost Wikipedia and trusted domains (0.15 for wikipedia + 0.2 for trusted)
- ✅ Sort results by relevance score descending (highest first)
- ✅ Boost results with long snippets >200 chars (+0.1 boost)
- ✅ Limit results to MAX_RESULTS (10)

**Key Findings:**
- Deduplication uses exact URL matching (keeps first occurrence)
- Score boosting: Wikipedia gets +0.15, trusted domains get +0.2
- Long snippets (>200 chars) get +0.1 boost
- Scores are capped at 1.0 using Math.min
- Final results sorted descending by relevanceScore
- Limited to 10 total results

### 4. extractDomain Hostname Extraction (Requirement 3.5)
- ✅ Extract domain from various URL formats (https, http, paths, queries)
- ✅ Handle invalid URLs gracefully (return 'unknown')

**Key Findings:**
- Uses URL API for parsing
- Removes "www." prefix from hostname
- Returns 'unknown' for invalid URLs (empty string, null, undefined, non-URL strings)
- FTP protocol URLs are valid and parsed correctly (returns domain)

### 5. createMainAnswer Formatting (Requirement 3.4)
- ✅ Format direct answer for "what is" questions (use top result snippet)
- ✅ Format conversational answer for general questions (synthesized summary + key points)
- ✅ Handle empty results gracefully (friendly error message)

**Key Findings:**
- "what is" and "who is" questions get direct answer format with top result snippet
- Other questions get conversational format with synthesized summary
- Key points displayed as numbered list (1., 2., 3.)
- Source attribution always included
- Empty results return helpful message: "couldn't find specific information"

### 6. synthesizeInformation Key Point Extraction
- ✅ Extract key points from result snippets (sentences with numbers, capital letters, >40 chars)
- ✅ Handle empty results array (return empty keyPoints, 'No information found', confidence 0)
- ✅ Calculate confidence based on result quality (0.5 + count/10 * 0.3 + topScore * 0.2, capped at 1.0)

**Key Findings:**
- Key points extracted from top 3 results
- Sentences split on [.!?] and filtered by length >20 chars
- Key fact criteria: contains numbers, starts with capital, length >40 chars
- Maximum 5 key points returned
- Summary created from first 3 sentences
- Confidence formula: `Math.min(0.5 + (resultCount/10)*0.3 + topRelevance*0.2, 1.0)`

## Baseline Behavior Summary

The following behaviors are captured and MUST remain unchanged after implementing the fix:

1. **SearXNG Result Parsing**: HTTP 200 responses parse into SearchResult objects with proper fallbacks
2. **Wikipedia 4-Element Array**: Array format [query, titles, descriptions, urls] parsed correctly
3. **Result Deduplication**: Exact URL matching removes duplicates (keeps first)
4. **Domain Boosting**: Wikipedia +0.15, trusted domains +0.2, long snippets +0.1
5. **Relevance Sorting**: Descending order by relevanceScore
6. **Domain Extraction**: URL hostname parsing with "www." removal
7. **Answer Formatting**: Direct format for "what is" questions, conversational format for others
8. **Key Point Extraction**: Sentences from top 3 results with smart filtering
9. **Confidence Calculation**: Formula based on result count and top relevance score
10. **Result Limiting**: Maximum 10 results returned

## Next Steps

After implementing the exponential backoff and circuit breaker fix (Task 5), re-run these tests to verify:
- All 20 tests still pass
- No regressions introduced
- Baseline behavior preserved for HTTP 200 responses
