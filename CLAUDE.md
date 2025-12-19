# CLAUDE.md - AI Assistant Guidelines

This file provides guidance for AI assistants working with this repository.

## Repository Overview

**Repository**: landerks/Claude
**Status**: New repository (initial setup)
**Primary Branch**: `main` (to be established)

## Project Structure

This is a newly initialized repository. As the project develops, this section will be updated to reflect the codebase structure.

```
/
├── CLAUDE.md          # AI assistant guidelines (this file)
└── .git/              # Git repository data
```

## Development Conventions

### Git Workflow

1. **Branch Naming**
   - Feature branches: `feature/<description>`
   - Bug fixes: `fix/<description>`
   - Documentation: `docs/<description>`
   - AI-assisted work: `claude/<description>-<session-id>`

2. **Commit Messages**
   - Use clear, descriptive commit messages
   - Focus on the "why" rather than the "what"
   - Keep the first line under 72 characters
   - Use imperative mood (e.g., "Add feature" not "Added feature")

3. **Pull Requests**
   - Include a summary of changes
   - Reference any related issues
   - Include a test plan when applicable

### Code Style

*(To be defined as the project develops)*

When adding code to this repository:
- Follow language-specific best practices
- Maintain consistency with existing code patterns
- Include appropriate documentation and comments
- Write tests for new functionality

## AI Assistant Instructions

### General Guidelines

1. **Before Making Changes**
   - Read and understand existing code before modifying
   - Check for existing patterns and conventions
   - Review recent commits for context

2. **When Implementing Features**
   - Keep changes focused and minimal
   - Avoid over-engineering solutions
   - Don't add features beyond what was requested
   - Prefer editing existing files over creating new ones

3. **Code Quality**
   - Avoid introducing security vulnerabilities (OWASP Top 10)
   - Don't add unnecessary error handling for impossible scenarios
   - Keep solutions simple and maintainable

4. **Documentation**
   - Update this CLAUDE.md when project structure changes
   - Document non-obvious code decisions
   - Keep documentation concise and practical

### Testing Requirements

*(To be defined as the project develops)*

### Build & Run Commands

*(To be defined as the project develops)*

## Key Files

| File | Purpose |
|------|---------|
| `CLAUDE.md` | AI assistant guidelines and project documentation |

## Common Tasks

### Setting Up the Project

```bash
# Clone the repository
git clone <repository-url>
cd Claude

# Additional setup steps will be added as the project develops
```

### Making Changes

```bash
# Create a feature branch
git checkout -b feature/your-feature-name

# Make your changes, then commit
git add .
git commit -m "Add: description of your changes"

# Push to remote
git push -u origin feature/your-feature-name
```

## Notes for AI Assistants

- This repository is in its initial state
- Update this file as the project structure evolves
- When adding new technologies or frameworks, document them here
- Track any environment requirements or dependencies
- Note any non-obvious design decisions or architectural choices

---

*Last updated: 2024-12-19*
*This file should be updated whenever significant changes are made to the project structure or conventions.*
