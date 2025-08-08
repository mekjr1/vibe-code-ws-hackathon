#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { AgricreditoStack } from '../lib/agricredito-stack';
import { AwsSolutionsChecks } from 'cdk-nag';

const app = new cdk.App();

new AgricreditoStack(app, 'AgricreditoStack', {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: 'us-west-2',
  },
});

// Apply CDK Nag for security best practices (disabled for MVP deployment)
// cdk.Aspects.of(app).add(new AwsSolutionsChecks({ verbose: true }));