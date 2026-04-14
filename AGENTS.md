# AGENTS.md - AI Coding Agent Guidelines

This document provides essential information for AI coding agents operating in the BRA Website repository.

## 📋 Project Overview

**BRA Website** is a full-stack Node.js application for "Bâtiment Rénovation Aménagement" (Building Renovation Fitting).
- **Tech Stack**: Express.js (backend), Vanilla JavaScript (frontend), SQLite/PostgreSQL (database)
- **Architecture**: MVC-inspired with Service Layer pattern
- **No Build Step**: Pure JavaScript (ES6+), no transpilation required

## 🛠️ Build/Lint/Test Commands

### Development
```bash
npm run dev              # Start development server with nodemon (auto-reload)
npm start                # Start production server
```

### Testing
```bash
npm test                 # Run all tests with coverage report
npm run test:watch       # Run tests in watch mode (for active development)

# Run a single test file
npx jest backend/tests/textParser.test.js

# Run a single test suite
npx jest backend/tests/textParser.test.js -t "extractTitle"

# Run with verbose output
npx jest --verbose

# Update snapshots (if applicable)
npx jest -u
```

**Test Configuration** (`jest.config.js`):
- Environment: Node.js
- Coverage target: >70%
- Test location: `backend/tests/*.test.js`
- Coverage excludes: `backend/src/server.js`

### Database
```bash
npm run db:migrate       # Run database migrations
npm run db:seed          # Seed database with initial data
node backend/src/database/setup-admin.js  # Create admin user
```

### Linting
**No ESLint/Prettier configured**. Follow `.editorconfig` settings:
- Indentation: 2 spaces
- Charset: UTF-8
- Line endings: LF
- Trim trailing whitespace: yes
- Insert final newline: yes

### Audit & Security
```bash
npm audit                # Check for vulnerabilities
npm audit fix            # Auto-fix vulnerabilities (with care)
```

## 📐 Code Style Guidelines

### JavaScript

**General Principles**:
- ES6+ syntax with async/await (NO callbacks, NO .then())
- Semicolons: REQUIRED at end of statements
- Quotes: Single quotes `'...'` (except in JSX if ever added)
- Strict mode: Use `'use strict';` in new files
- One file = one responsibility

**Naming Conventions**:
```javascript
// Variables and functions: camelCase
const userName = 'John';
function fetchUserData() {}

// Constants: UPPER_SNAKE_CASE
const MAX_RETRIES = 3;
const API_BASE_URL = 'https://api.example.com';

// Classes: PascalCase
class UserManager {}

// Private methods/props: prefix with underscore
class Example {
  _privateMethod() {}
}

// File names: camelCase.js or kebab-case.js
// Examples: userController.js, text-parser.js
```

**Imports & Exports**:
```javascript
// Prefer const destructuring for imports
const { someFn, anotherFn } = require('./utils');

// Explicit exports at bottom of file
module.exports = {
  fetchData,
  processData
};

// Or individual exports
exports.fetchData = fetchData;
```

**Function Style**:
```javascript
// Max 50 lines per function (ideal)
// Use arrow functions for callbacks
const numbers = [1, 2, 3].map(n => n * 2);

// Use traditional functions for methods
function calculateTotal(items) {
  return items.reduce((sum, item) => sum + item.price, 0);
}

// Async/await for promises (NO .then()/.catch())
async function fetchProjects() {
  try {
    const data = await api.getProjects();
    return data;
  } catch (error) {
    logger.error('Failed to fetch projects', error);
    throw error;
  }
}
```

### Types & Validation

**JSDoc for Public Functions** (REQUIRED):
```javascript
/**
 * Fetches Instagram posts filtered by keyword
 * @param {string} keyword - Filtering keyword (e.g., "PROJET")
 * @param {number} [limit=50] - Maximum posts to fetch
 * @returns {Promise<Array<Object>>} Filtered posts with metadata
 * @throws {Error} If API request fails
 */
async function fetchInstagramPosts(keyword, limit = 50) {
  // Implementation...
}
```

**Input Validation**:
- Backend: Use `express-validator` for all API endpoints
- Sanitize HTML: Use `DOMPurify` (via isomorphic-dompurify)
- Database: ALWAYS use prepared statements (SQL injection prevention)

**Type Safety** (informal):
```javascript
// Use clear variable names that indicate type
const userList = [];        // Array
const userCount = 0;        // Number
const isActive = true;      // Boolean
const userData = {};        // Object
const userName = '';        // String
```

### Error Handling

**ALWAYS wrap async operations**:
```javascript
// ✅ CORRECT
async function riskyOperation() {
  try {
    const result = await externalApi.call();
    return result;
  } catch (error) {
    logger.error('Operation failed', { error: error.message });
    throw error; // Re-throw or handle gracefully
  }
}

// ❌ WRONG - No error handling
async function riskyOperation() {
  const result = await externalApi.call();
  return result;
}
```

**HTTP Error Responses** (Backend):
- 200: Success (GET, PUT, DELETE)
- 201: Created (POST)
- 400: Bad request (validation failure)
- 401: Unauthorized (authentication required)
- 403: Forbidden (insufficient permissions)
- 404: Not found
- 500: Internal server error

### Logging

**Use Pino Logger** (NEVER `console.log`):
```javascript
const logger = require('./utils/logger');

// Log levels
logger.debug('Detailed debug info');    // Development only
logger.info('Normal operation');        // General info
logger.warn('Warning condition');       // Warnings
logger.error('Error occurred', error);  // Errors

// Include context
logger.info({ userId: 123, action: 'login' }, 'User logged in');
```

### Comments

**When to Comment**:
- Complex algorithms or business logic
- Non-obvious optimizations
- Public API functions (JSDoc)
- TODO/FIXME markers with context

**When NOT to Comment**:
```javascript
// ❌ BAD - Obvious comment
// Increment counter
counter++;

// ✅ GOOD - Self-documenting code
const isEligibleForDiscount = (user.age >= 65 || user.isPremium);
```

## 🎨 Frontend Guidelines

### HTML
- Semantic HTML5 tags (`<header>`, `<nav>`, `<main>`, `<article>`, `<footer>`)
- ARIA roles for accessibility (`role="navigation"`, `aria-label="..."`)
- Alt text REQUIRED for all images
- Form labels associated with inputs

### CSS
- **Mobile-first**: Write base styles for mobile, use media queries for desktop
- **CSS Variables**: Use existing variables in `:root` (see `frontend/public/css/main.css`)
- **Class Naming**: BEM-like or descriptive (e.g., `.hero-section`, `.contact-form`)
- Prefix custom classes with `bra-` if needed
- AVOID `!important` except for utilities
- **Accessibility**: WCAG AA contrast minimum (4.5:1 for normal text)

### JavaScript (Frontend)
- **Vanilla JS Only** - NO frameworks (React, Vue, Angular, etc.)
- **Avoid global scope pollution** - Use IIFE or modules
```javascript
// ✅ GOOD - IIFE pattern
(function() {
  'use strict';
  // Your code here
})();
```
- **Event Listeners**: Always use `addEventListener`, never inline `onclick`
- **Prefer `const` and `let`** over `var`
- **Keyboard Navigation**: Ensure all interactive elements work with keyboard

## 🔧 Backend Guidelines

### Architecture Layers

**Controllers** (`backend/src/controllers/`):
- Handle HTTP requests/responses
- Validate inputs (express-validator)
- Call services for business logic
- Return JSON responses

**Services** (`backend/src/services/`):
- Business logic only
- Database-agnostic when possible
- Accept dependencies via parameters (db, logger, config)
- Return data or throw errors

**Database** (`backend/src/database/`):
- Data access layer
- SQL queries and schema
- Support both SQLite and PostgreSQL
- Use prepared statements ALWAYS

**Middleware** (`backend/src/middleware/`):
- Authentication (Basic Auth, JWT)
- Validation (express-validator)
- Rate limiting
- Error handling

**Routes** (`backend/src/routes/`):
- Define endpoints only
- Apply middleware chains
- Delegate to controllers

### API Design

**RESTful Conventions**:
```
GET    /api/projects        - List all projects
GET    /api/projects/:id    - Get single project
POST   /api/projects        - Create project
PUT    /api/projects/:id    - Update project
DELETE /api/projects/:id    - Delete project
```

**Always return JSON**:
```javascript
res.status(200).json({ success: true, data: projects });
res.status(400).json({ success: false, error: 'Invalid input' });
```

### Security Rules

**CRITICAL - NEVER**:
- Commit secrets (API keys, passwords, tokens) - Use `.env`
- Trust user input - ALWAYS validate and sanitize
- Use string concatenation for SQL - Use prepared statements
- Expose stack traces in production

**ALWAYS**:
- Hash passwords with bcrypt (10+ rounds)
- Validate inputs with express-validator
- Sanitize HTML with DOMPurify
- Use Helmet for security headers
- Apply rate limiting to sensitive endpoints
- Log security events (failed logins, unauthorized access)

## 📝 Git Commit Guidelines

**Conventional Commits Format**:
```
type(scope): description

[optional body]

[optional footer]
```

**Types**:
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation only
- `style`: Formatting (no code change)
- `refactor`: Code refactoring (no feature/bug change)
- `test`: Add/modify tests
- `chore`: Maintenance (deps, config)

**Examples**:
```
feat(api): add endpoint to filter projects by location
fix(sync): correct title extraction from Instagram posts
docs(readme): update deployment instructions
refactor(textParser): simplify extractTitle function
test(textParser): add tests for normalizeText edge cases
chore(deps): update express to 4.18.3
```

**Commit Checklist**:
- [ ] Tests pass (`npm test`)
- [ ] Code follows style guidelines
- [ ] No secrets committed
- [ ] Documentation updated (if needed)
- [ ] CHANGELOG.md updated (for significant changes)

## 🧪 Testing Best Practices

**Test Structure**:
```javascript
describe('Component/Function Name', () => {
  test('should do specific thing', () => {
    // Arrange
    const input = 'test';
    
    // Act
    const result = functionUnderTest(input);
    
    // Assert
    expect(result).toBe('expected');
  });
});
```

**Coverage Requirements**:
- New code: Aim for >80% coverage
- Overall: Maintain >70% coverage
- Critical paths: 100% coverage (auth, payment, data integrity)

**What to Test**:
- Public API functions
- Edge cases and error conditions
- Security validations
- Business logic

**What NOT to Test**:
- Third-party libraries
- Simple getters/setters
- Framework internals

## 📦 Dependencies

**Before Adding a Dependency**:
1. Check if functionality can be implemented simply without it
2. Verify active maintenance (commits in last 6 months)
3. Check license compatibility
4. Run `npm audit` after installation
5. Document WHY it's needed in commit message

**Prefer Existing Dependencies**:
- HTTP requests → `axios` (already included)
- Validation → `express-validator` (already included)
- Logging → `pino` (already included)
- Dates → Native `Date` or existing utilities

## 🔒 Environment Configuration

**Use `.env` for ALL configuration**:
- NEVER hardcode URLs, credentials, or secrets
- Document new variables in `.env.example`
- Use `process.env.VARIABLE_NAME` in code
- Provide sensible defaults where appropriate

**Required Variables**: See `.env.example` for full list

## 📚 Documentation

**Update When Changing**:
- `README.md` - Major features, setup instructions
- `CHANGELOG.md` - All notable changes (follow Keep a Changelog format)
- `.env.example` - New environment variables
- `GUIDE_ADMIN.md` - Admin panel features
- Inline comments - Complex business logic

**JSDoc for Public APIs** (REQUIRED):
- All exported functions
- All API endpoints (via comments)
- All service methods

## ✅ Pre-Commit Checklist

Before committing, verify:
- [ ] `npm test` passes
- [ ] No `console.log` in code (use `logger` instead)
- [ ] No secrets in code
- [ ] JSDoc added for new public functions
- [ ] Code follows naming conventions
- [ ] Error handling present for async operations
- [ ] `.env.example` updated if new variables added
- [ ] Commit message follows Conventional Commits

## 🚨 Common Pitfalls to Avoid

1. **Don't use callbacks** - Use async/await
2. **Don't use `var`** - Use `const` or `let`
3. **Don't mutate parameters** - Create new objects
4. **Don't skip error handling** - Always try/catch async code
5. **Don't trust user input** - Validate and sanitize
6. **Don't concatenate SQL** - Use prepared statements
7. **Don't use global variables** - Pass dependencies
8. **Don't skip tests** - Write tests for new features

## 📞 Questions?

For clarification, check:
- `CONTRIBUTING.md` - Detailed contribution guide
- `README.md` - Project overview and setup
- `QUICKSTART.md` - Quick setup guide
- Existing code - Follow established patterns

---

**Remember**: Code quality matters. Write code that your future self (and other agents) will thank you for.
