# Scheduler for Angular

> **Alpha (0.3.0).** It works, and the API may still change before 1.0. See the [changelog](https://github.com/beez365-labs/scheduler/blob/main/CHANGELOG.md), and tell us what surprises you in an [issue](https://github.com/beez365-labs/scheduler/issues).

A lightweight, feature-rich scheduler component for Angular applications with advanced styling capabilities and complete design control.

## Features

- 📅 **Multiple View Types**: Month, Week, Day, and List views
- 🎯 **Event Management**: Create, edit, delete, and drag-and-drop events
- 🎨 **Complete Styling Control**: Advanced theming and custom component design
- 📱 **Responsive**: Works seamlessly on desktop and mobile devices
- 🚀 **Lightweight**: Minimal dependencies and optimized bundle size
- 🔧 **TypeScript**: Full TypeScript support with type definitions
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the library, run:

```bash
ng build scheduler-angular
```

This command will compile your project, and the build artifacts will be placed in the `dist/` directory.

### Publishing the Library

Once the project is built, you can publish your library by following these steps:

1. Navigate to the `dist` directory:
   ```bash
   cd dist/scheduler-angular
   ```

2. Run the `npm publish` command to publish your library to the npm registry:
   ```bash
   npm publish
   ```

## Running unit tests

To execute unit tests with the [Karma](https://karma-runner.github.io) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
