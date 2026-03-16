# Test Suite for MonitorApp

This directory contains comprehensive regression tests for the MonitorApp application.

## Overview

The test suite is built using:
- **Vitest** - Fast unit test framework
- **React Testing Library** - For testing React components
- **jsdom** - DOM environment for testing

## Test Files

### 1. `MendixService.test.ts`
Tests for the MendixService module, focusing on:
- **Version Detection** - The core functionality for detecting Mendix runtime versions
- **API Integration** - Mocking and testing API calls
- **Error Handling** - Graceful degradation when APIs fail
- **Edge Cases** - Malformed data, missing fields, etc.

#### Key Test Scenarios:
- ✅ Version resolution from package ID mapping (Priority 1)
- ✅ Version resolution from direct package ID lookup (Priority 2)
- ✅ Partial version matching (Priority 3.5)
- ✅ **Fallback to repo version when packages API returns 404** (Regression Test)
- ✅ Multiple environments with different version sources
- ✅ App status determination based on environment states
- ✅ Handling of malformed package data
- ✅ API error handling

### 2. `App.test.tsx`
Tests for the main App component, focusing on:
- **UI Rendering** - Correct display of app cards and information
- **User Interactions** - Filtering, modals, refresh functionality
- **State Management** - Loading states, data updates
- **Accessibility** - Proper element labels and roles

#### Key Test Scenarios:
- ✅ Initial loading state
- ✅ App card display with correct information
- ✅ Status badge colors (Healthy, Warning, Down)
- ✅ Environment badges with correct status
- ✅ Search filtering
- ✅ Status filtering
- ✅ Cloud provider filtering
- ✅ Statistics display
- ✅ Refresh functionality
- ✅ Add App modal
- ✅ App Detail modal
- ✅ Sandbox apps section toggle

## Running Tests

### Run all tests
```bash
npm test
```

### Run tests in watch mode
```bash
npm test -- --watch
```

### Run tests with UI
```bash
npm run test:ui
```

### Run tests with coverage
```bash
npm run test:coverage
```

### Run specific test file
```bash
npm test -- MendixService.test.ts
```

### Run specific test suite
```bash
npm test -- -t "Version Detection"
```

## Test Structure

### Test Organization
Tests are organized using `describe` blocks to group related tests:
- **Feature-level** - High-level functionality (e.g., "Version Detection")
- **Scenario-level** - Specific use cases (e.g., "should resolve version from package ID mapping")
- **Edge Cases** - Boundary conditions and error scenarios

### Test Naming Convention
Tests use descriptive names that follow the pattern:
```
should <expected behavior> when <condition>
```

Example:
```
should resolve version from package ID mapping when package ID is available
```

## Mocking Strategy

### API Calls
All API calls are mocked using `vi.mock()`:
```typescript
vi.mock('axios');
vi.mocked(axios.get).mockResolvedValue({ data: mockData });
```

### Environment Variables
Environment variables are stubbed in the setup file:
```typescript
vi.stubEnv('VITE_MENDIX_PAT', 'test-pat-token');
```

## Regression Testing

### Critical Regression Tests
The following tests are critical for preventing regressions:

1. **Version Detection with 404 Errors**
   - Location: `MendixService.test.ts` - "should fall back to repo version when packages API returns 404"
   - Purpose: Ensures the app gracefully handles API failures and uses repo version as fallback
   - Related Issue: Version detection issue for app `8f0167d6-8a36-49a2-8cb0-9f27800bc13d`

2. **Partial Version Matching**
   - Location: `MendixService.test.ts` - "should resolve version from partial version matching"
   - Purpose: Ensures version matching works when environment version is a prefix of package version
   - Example: `"10.12.0"` matches `"10.12.0.80126"`

3. **Multiple Environment Version Resolution**
   - Location: `MendixService.test.ts` - "should handle multiple environments with different version sources"
   - Purpose: Ensures each environment gets the correct version from its respective source

## Adding New Tests

### When to Add Tests
- When fixing a bug
- When adding a new feature
- When refactoring existing code
- When edge cases are discovered

### Test Template
```typescript
describe('Feature Name', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should do something when condition is met', async () => {
    // Arrange
    const mockData = { /* ... */ };
    vi.mocked(axios.get).mockResolvedValue({ data: mockData });

    // Act
    const result = await functionUnderTest();

    // Assert
    expect(result).toEqual(expectedResult);
  });
});
```

## Best Practices

1. **Test Behavior, Not Implementation**
   - Focus on what the code does, not how it does it
   - Test user-facing behavior for UI components

2. **Use Descriptive Test Names**
   - Make test names self-documenting
   - Include the expected behavior and condition

3. **Keep Tests Independent**
   - Each test should be able to run in isolation
   - Use `beforeEach` to reset state

4. **Mock External Dependencies**
   - Mock API calls, timers, and other external services
   - Don't rely on real data or services

5. **Test Edge Cases**
   - Test with empty data, null values, and error conditions
   - Test boundary conditions

6. **Use waitFor for Async Operations**
   - Use `waitFor` when testing async UI updates
   - Don't use arbitrary timeouts

## Continuous Integration

These tests should be run as part of CI/CD pipeline:
```yaml
# Example GitHub Actions workflow
- name: Run tests
  run: npm test
```

## Troubleshooting

### Tests Failing Due to Mock Issues
- Check that all API calls are properly mocked
- Verify mock data structure matches expected format
- Ensure `vi.clearAllMocks()` is called in `beforeEach`

### Tests Failing Due to Timing Issues
- Use `waitFor` instead of `setTimeout`
- Check for race conditions in async operations
- Verify that all promises are properly awaited

### Tests Failing Due to Environment Issues
- Check that environment variables are properly stubbed
- Verify that the test environment is correctly configured
- Check for conflicts with real environment variables

## Coverage Goals

- **Overall Coverage**: 80%+
- **Critical Paths**: 100% coverage
- **Error Handling**: 100% coverage

## Resources

- [Vitest Documentation](https://vitest.dev/)
- [React Testing Library Documentation](https://testing-library.com/react)
- [Testing Best Practices](https://kentcdodds.com/blog/common-mistakes-with-react-testing-library)