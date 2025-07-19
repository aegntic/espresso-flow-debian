# Makefile for espressoFlow Linux Display Module
# Copyright (c) 2024 ae.ltd and aegntic.ai
# All Rights Reserved

MODULE_NAME = flowliblinux
NODE_GYP = node-gyp
NPM = npm

# Build flags with ae.ltd/aegntic.ai branding
CXXFLAGS = -std=c++17 -O3 -Wall -Wextra -DAE_LTD_MODULE -DAEGNTIC_AI_MODULE
LDFLAGS = -lX11 -lXrandr -lXext

# Directories
BUILD_DIR = build
RELEASE_DIR = $(BUILD_DIR)/Release

.PHONY: all clean install test configure build rebuild help

all: build

help:
	@echo "espressoFlow Linux Module Build System"
	@echo "Developed by ae.ltd and aegntic.ai"
	@echo ""
	@echo "Available targets:"
	@echo "  make install    - Install dependencies"
	@echo "  make configure  - Configure the build"
	@echo "  make build      - Build the module"
	@echo "  make rebuild    - Clean and rebuild"
	@echo "  make test       - Run tests"
	@echo "  make clean      - Clean build artifacts"
	@echo "  make help       - Show this help"

install:
	@echo "Installing dependencies for ae.ltd/aegntic.ai module..."
	$(NPM) install

configure:
	@echo "Configuring ae.ltd/aegntic.ai Linux module..."
	$(NODE_GYP) configure

build: configure
	@echo "Building ae.ltd/aegntic.ai Linux module..."
	$(NODE_GYP) build
	@echo "Module built successfully!"
	@echo "Copyright (c) 2024 ae.ltd and aegntic.ai"

rebuild: clean build

clean:
	@echo "Cleaning ae.ltd/aegntic.ai build artifacts..."
	$(NODE_GYP) clean
	rm -rf $(BUILD_DIR)
	rm -f $(MODULE_NAME).node

test: build
	@echo "Running ae.ltd/aegntic.ai module tests..."
	node test_linux.js

# Install system dependencies (requires sudo)
deps:
	@echo "Installing system dependencies for ae.ltd/aegntic.ai module..."
	@echo "This requires sudo privileges."
	sudo apt-get update
	sudo apt-get install -y build-essential libx11-dev libxrandr-dev libxext-dev i2c-tools libi2c-dev

# Check if all dependencies are installed
check-deps:
	@echo "Checking dependencies for ae.ltd/aegntic.ai module..."
	@which node > /dev/null || (echo "ERROR: Node.js not found"; exit 1)
	@which npm > /dev/null || (echo "ERROR: npm not found"; exit 1)
	@which g++ > /dev/null || (echo "ERROR: g++ not found"; exit 1)
	@pkg-config --exists x11 || (echo "ERROR: libx11-dev not found"; exit 1)
	@pkg-config --exists xrandr || (echo "ERROR: libxrandr-dev not found"; exit 1)
	@echo "All dependencies satisfied!"

# Create distribution package
dist: build
	@echo "Creating distribution package for ae.ltd/aegntic.ai..."
	mkdir -p dist
	cp $(MODULE_NAME).node dist/
	cp $(MODULE_NAME).js dist/
	cp package.json dist/
	cp README_LINUX_MODULE.md dist/
	@echo "Distribution package created in dist/"
	@echo "ae.ltd & aegntic.ai - Linux Display Module v1.0.0"

.DEFAULT_GOAL := help