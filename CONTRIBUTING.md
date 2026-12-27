# Contributing to Scheduler for Angular

Thank you for your interest in contributing to Scheduler for Angular! This document provides guidelines for contributing to this project.

## 🚀 Getting Started

### Prerequisites

- Node.js >= 18.0.0
- npm >= 8.0.0
- Angular CLI

### Development Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/beez365-labs/scheduler.git
   cd scheduler
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the demo application** (builds the core and the library first)
   ```bash
   npm run start:angular-demo
   ```

## 📁 Project Structure

- `packages/core/` - `@beez365/scheduler-core`, framework-free logic (Vitest: `npm run test:core`)
- `packages/angular/` - `@beez365/scheduler-angular`, the Angular library (Karma: `npm run test:angular`)
- `packages/react/` - `@beez365/scheduler-react`, the React library, being built (Vitest in Chrome: `npm run test:react`)
- `demos/angular/` - Demo application for testing
- `dist/` - Built output

`npm test` runs the tests of every package.

## 🔧 Development Workflow

### Building the Library

```bash
# Build once
npm run build:angular

# Watch mode for development
npm run watch:angular
```

### Running the Demo

```bash
npm start
```

### Testing Changes

1. Make changes to the library code
2. Build the core and the library: `npm run build:core && npm run build:angular`
3. Test changes in the demo application
4. Verify no console errors or build warnings

## 📋 Code Standards

- Use TypeScript strict mode
- Follow Angular best practices
- Use standalone components
- Implement proper error handling
- Write clear, descriptive commit messages
- Include JSDoc comments for public APIs

## 🎯 Pull Request Process

1. **Fork** the repository
2. **Create** a feature branch: `git checkout -b feature/amazing-feature`
3. **Make** your changes
4. **Test** thoroughly using the demo application
5. **Build** the library: `npm run build:angular`
6. **Commit** with descriptive messages
7. **Push** to your fork: `git push origin feature/amazing-feature`
8. **Create** a Pull Request

### Pull Request Requirements

- [ ] Code builds without errors
- [ ] Demo application works correctly
- [ ] No console errors or warnings
- [ ] Changes are tested
- [ ] Documentation updated if needed
- [ ] Commit messages are descriptive

## 🐛 Reporting Issues

When reporting issues, please include:

- Angular version
- Browser and version
- Steps to reproduce
- Expected vs actual behavior
- Console errors (if any)

## 📄 License

By contributing, you agree that your contributions will be licensed under the MIT License.

## 🤝 Code of Conduct

Please be respectful and constructive in all interactions. We're here to build something great together!

## 📞 Questions?

Feel free to open an issue for questions or join the discussions in the repository.
