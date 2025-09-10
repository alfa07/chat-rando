# Overview

This is a real-time chat application built with React (frontend) and Express.js (backend) using WebSocket connections for live messaging. The application features a modern UI built with shadcn/ui components and Tailwind CSS, providing users with an instant messaging experience similar to modern chat platforms. Users can send messages in real-time, see typing indicators, and view active user counts without requiring authentication.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **UI Components**: shadcn/ui component library with Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming
- **State Management**: React hooks with custom WebSocket hook for real-time communication
- **Routing**: Wouter for lightweight client-side routing
- **Data Fetching**: TanStack React Query for API state management (though minimal API usage in this chat-focused app)

## Backend Architecture
- **Runtime**: Node.js with Express.js server
- **Real-time Communication**: WebSocket server using the 'ws' library for instant messaging
- **Storage Strategy**: In-memory storage with fallback architecture for database integration
- **Session Management**: Temporary user sessions without persistent authentication
- **Development Setup**: Hot reloading with Vite integration for seamless development

## Data Storage Solutions
- **Primary Storage**: In-memory storage implementation for development and testing
- **Database Ready**: Drizzle ORM configured for PostgreSQL with schema definitions
- **Schema Design**: Users and messages tables with proper relationships and constraints
- **Migration Support**: Drizzle Kit for database schema migrations

## Real-time Features
- **WebSocket Communication**: Bidirectional communication for instant messaging
- **Typing Indicators**: Real-time typing status updates
- **User Presence**: Active user tracking and connection status
- **Message Broadcasting**: Efficient message distribution to all connected clients
- **Connection Management**: Automatic reconnection and error handling

## Development Experience
- **Type Safety**: Full TypeScript coverage across frontend, backend, and shared schemas
- **Development Tools**: Hot reloading, error overlays, and development banners
- **Code Organization**: Shared schemas between client and server for consistency
- **Path Aliases**: Clean import paths using TypeScript path mapping

# External Dependencies

## UI and Styling
- **shadcn/ui**: Complete component library built on Radix UI primitives
- **Tailwind CSS**: Utility-first CSS framework with custom design system
- **Radix UI**: Headless UI components for accessibility and functionality
- **Lucide React**: Icon library for consistent iconography

## Real-time Communication
- **WebSocket (ws)**: Server-side WebSocket implementation for real-time messaging
- **Native WebSocket API**: Client-side WebSocket communication

## Database and ORM
- **Drizzle ORM**: Type-safe database toolkit for PostgreSQL
- **@neondatabase/serverless**: Serverless PostgreSQL driver for cloud deployment
- **Drizzle Kit**: Database migration and introspection tools

## Development Tools
- **Vite**: Fast build tool and development server
- **TypeScript**: Type safety across the entire application
- **TanStack React Query**: Server state management (minimal usage in this project)
- **Wouter**: Lightweight routing library for React

## Form and Validation
- **React Hook Form**: Form state management with minimal re-renders
- **Zod**: Schema validation for type-safe data handling
- **@hookform/resolvers**: Integration between React Hook Form and Zod

## Utilities
- **date-fns**: Date formatting and manipulation
- **clsx & tailwind-merge**: Conditional className composition
- **class-variance-authority**: Type-safe variant management for components