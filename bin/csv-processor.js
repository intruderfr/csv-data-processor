#!/usr/bin/env node

/**
 * CSV Data Processor CLI
 * A powerful Node.js tool for processing and analyzing CSV data
 */

const { program } = require('commander');
const CSVProcessor = require('../src/index');
const chalk = require('chalk');
const ora = require('ora');

// Initialize processor
const processor = new CSVProcessor();

// Program info
program
  .name('csv-processor')
  .description('A powerful CLI tool for processing, analyzing, and transforming CSV data')
  .version('1.0.0');

// Analyze command
program
  .command('analyze')
  .description('Analyze CSV file and show statistics')
  .argument('<file>', 'path to CSV file')
  .option('-d, --delimiter <char>', 'CSV delimiter', ',')
  .option('-o, --output <file>', 'save analysis to file')
  .action(async (file, options) => {
    const spinner = ora('Analyzing CSV data...').start();
    try {
      const analysis = await processor.analyze(file, options);
      spinner.stop();
      console.log(chalk.green('✓ Analysis complete'));
      processor.displayAnalysis(analysis);
      
      if (options.output) {
        await processor.saveAnalysis(analysis, options.output);
        console.log(chalk.blue(`📊 Analysis saved to ${options.output}`));
      }
    } catch (error) {
      spinner.stop();
      console.error(chalk.red('✗ Error:'), error.message);
      process.exit(1);
    }
  });

// Filter command
program
  .command('filter')
  .description('Filter CSV data based on conditions')
  .argument('<file>', 'path to CSV file')
  .requiredOption('-c, --column <name>', 'column name to filter')
  .requiredOption('-o, --operator <op>', 'filter operator (equals, gt, lt, gte, lte, contains, etc.)')
  .requiredOption('-v, --value <val>', 'filter value')
  .option('-d, --delimiter <char>', 'CSV delimiter', ',')
  .option('--output <file>', 'output file path')
  .option('--format <fmt>', 'output format (csv, json, xml)', 'csv')
  .action(async (file, options) => {
    const spinner = ora('Filtering data...').start();
    try {
      const result = await processor.filter(file, options);
      spinner.stop();
      console.log(chalk.green(`✓ Filtered ${result.totalRows} rows to ${result.filteredRows} rows`));
      
      if (options.output) {
        await processor.saveData(result.data, options.output, options.format);
        console.log(chalk.blue(`💾 Results saved to ${options.output}`));
      } else {
        processor.displayPreview(result.data);
      }
    } catch (error) {
      spinner.stop();
      console.error(chalk.red('✗ Error:'), error.message);
      process.exit(1);
    }
  });

// Aggregate command
program
  .command('aggregate')
  .description('Group and aggregate CSV data')
  .argument('<file>', 'path to CSV file')
  .requiredOption('-g, --group-by <column>', 'column to group by')
  .requiredOption('-c, --agg-column <column>', 'column to aggregate')
  .requiredOption('-o, --operation <op>', 'aggregation operation (sum, avg, count, min, max)')
  .option('-d, --delimiter <char>', 'CSV delimiter', ',')
  .option('--output <file>', 'output file path')
  .option('--format <fmt>', 'output format (csv, json, xml)', 'csv')
  .action(async (file, options) => {
    const spinner = ora('Aggregating data...').start();
    try {
      const result = await processor.aggregate(file, options);
      spinner.stop();
      console.log(chalk.green(`✓ Aggregated data by ${options.groupBy}`));
      
      if (options.output) {
        await processor.saveData(result, options.output, options.format);
        console.log(chalk.blue(`💾 Results saved to ${options.output}`));
      } else {
        processor.displayPreview(result);
      }
    } catch (error) {
      spinner.stop();
      console.error(chalk.red('✗ Error:'), error.message);
      process.exit(1);
    }
  });

// Sort command
program
  .command('sort')
  .description('Sort CSV data by columns')
  .argument('<file>', 'path to CSV file')
  .requiredOption('-c, --column <name>', 'column to sort by')
  .option('--desc', 'sort in descending order')
  .option('-d, --delimiter <char>', 'CSV delimiter', ',')
  .option('--output <file>', 'output file path')
  .action(async (file, options) => {
    const spinner = ora('Sorting data...').start();
    try {
      const result = await processor.sort(file, options);
      spinner.stop();
      console.log(chalk.green(`✓ Sorted ${result.length} rows by ${options.column}`));
      
      if (options.output) {
        await processor.saveData(result, options.output, 'csv');
        console.log(chalk.blue(`💾 Results saved to ${options.output}`));
      } else {
        processor.displayPreview(result);
      }
    } catch (error) {
      spinner.stop();
      console.error(chalk.red('✗ Error:'), error.message);
      process.exit(1);
    }
  });

// Convert command
program
  .command('convert')
  .description('Convert CSV to different formats')
  .argument('<file>', 'path to CSV file')
  .requiredOption('-f, --format <fmt>', 'output format (json, xml, sql)')
  .requiredOption('-o, --output <file>', 'output file path')
  .option('-d, --delimiter <char>', 'CSV delimiter', ',')
  .option('-t, --table <name>', 'table name for SQL format')
  .action(async (file, options) => {
    const spinner = ora(`Converting to ${options.format.toUpperCase()}...`).start();
    try {
      await processor.convert(file, options);
      spinner.stop();
      console.log(chalk.green(`✓ Converted to ${options.format.toUpperCase()}`));
      console.log(chalk.blue(`💾 Output saved to ${options.output}`));
    } catch (error) {
      spinner.stop();
      console.error(chalk.red('✗ Error:'), error.message);
      process.exit(1);
    }
  });

// Clean command
program
  .command('clean')
  .description('Clean and deduplicate CSV data')
  .argument('<file>', 'path to CSV file')
  .option('--remove-duplicates', 'remove duplicate rows')
  .option('--remove-empty', 'remove rows with empty values')
  .option('--fill-missing <value>', 'fill missing values with specified value')
  .option('-d, --delimiter <char>', 'CSV delimiter', ',')
  .option('--output <file>', 'output file path')
  .action(async (file, options) => {
    const spinner = ora('Cleaning data...').start();
    try {
      const result = await processor.clean(file, options);
      spinner.stop();
      console.log(chalk.green(`✓ Cleaned data: ${result.originalRows} → ${result.cleanRows} rows`));
      
      if (options.output) {
        await processor.saveData(result.data, options.output, 'csv');
        console.log(chalk.blue(`💾 Clean data saved to ${options.output}`));
      } else {
        processor.displayPreview(result.data);
      }
    } catch (error) {
      spinner.stop();
      console.error(chalk.red('✗ Error:'), error.message);
      process.exit(1);
    }
  });

// Sample command
program
  .command('sample')
  .description('Extract random sample from CSV data')
  .argument('<file>', 'path to CSV file')
  .option('-s, --size <number>', 'sample size (number of rows)', parseInt)
  .option('-p, --percentage <percent>', 'sample percentage (1-100)', parseInt)
  .option('-d, --delimiter <char>', 'CSV delimiter', ',')
  .option('--output <file>', 'output file path')
  .action(async (file, options) => {
    if (!options.size && !options.percentage) {
      console.error(chalk.red('✗ Error: Must specify either --size or --percentage'));
      process.exit(1);
    }
    
    const spinner = ora('Sampling data...').start();
    try {
      const result = await processor.sample(file, options);
      spinner.stop();
      console.log(chalk.green(`✓ Sampled ${result.length} rows`));
      
      if (options.output) {
        await processor.saveData(result, options.output, 'csv');
        console.log(chalk.blue(`💾 Sample saved to ${options.output}`));
      } else {
        processor.displayPreview(result);
      }
    } catch (error) {
      spinner.stop();
      console.error(chalk.red('✗ Error:'), error.message);
      process.exit(1);
    }
  });

// Interactive command
program
  .command('interactive')
  .description('Launch interactive mode for exploratory data analysis')
  .argument('<file>', 'path to CSV file')
  .option('-d, --delimiter <char>', 'CSV delimiter', ',')
  .action(async (file, options) => {
    try {
      console.log(chalk.cyan('🚀 Launching interactive mode...'));
      await processor.interactive(file, options);
    } catch (error) {
      console.error(chalk.red('✗ Error:'), error.message);
      process.exit(1);
    }
  });

// Parse command line arguments
program.parse();