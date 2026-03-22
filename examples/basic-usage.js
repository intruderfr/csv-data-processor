/**
 * CSV Data Processor - Basic Usage Examples
 * Demonstrates how to use the CSV processor programmatically
 */

const CSVProcessor = require('../src/index');
const fs = require('fs').promises;
const path = require('path');

async function createSampleData() {
  // Create sample CSV data for demonstration
  const sampleData = `id,name,age,department,salary,hire_date
1,John Doe,30,Engineering,75000,2020-01-15
2,Jane Smith,28,Marketing,65000,2021-03-20
3,Bob Johnson,35,Engineering,85000,2019-07-10
4,Alice Brown,32,HR,60000,2020-11-05
5,Charlie Wilson,29,Marketing,68000,2021-01-12
6,Diana Ross,40,Engineering,95000,2018-05-30
7,Frank Miller,26,HR,55000,2022-02-14
8,Grace Lee,33,Marketing,72000,2020-08-22
9,Henry Chen,37,Engineering,90000,2017-12-01
10,Ivy Taylor,31,HR,62000,2021-06-18`;

  const samplePath = path.join(__dirname, 'sample-employees.csv');
  await fs.writeFile(samplePath, sampleData);
  return samplePath;
}

async function runExamples() {
  console.log('🚀 CSV Data Processor - Basic Usage Examples\n');

  try {
    // Create sample data
    const sampleFile = await createSampleData();
    console.log('✅ Sample data created at:', sampleFile);

    // Initialize processor
    const processor = new CSVProcessor();

    // Example 1: Analyze the data
    console.log('\n📊 Example 1: Data Analysis');
    console.log('=' * 50);
    const analysis = await processor.analyze(sampleFile);
    processor.displayAnalysis(analysis);

    // Example 2: Filter data (Engineers only)
    console.log('\n🔍 Example 2: Filter Data (Engineers only)');
    console.log('=' * 50);
    const engineerData = await processor.loadCSV(sampleFile);
    const engineers = engineerData.filter(row => 
      processor.operators.equals(row.department, 'Engineering')
    );
    console.log(`Found ${engineers.length} engineers:`);
    processor.displayPreview(engineers);

    // Example 3: Sort by salary (descending)
    console.log('\n💰 Example 3: Sort by Salary (Highest first)');
    console.log('=' * 50);
    const sortedData = await processor.sort(sampleFile, {
      column: 'salary',
      desc: true
    });
    console.log('Top earners:');
    processor.displayPreview(sortedData, 5);

    // Example 4: Aggregate salary by department
    console.log('\n🧮 Example 4: Average Salary by Department');
    console.log('=' * 50);
    const avgSalaryByDept = await processor.aggregate(sampleFile, {
      groupBy: 'department',
      aggColumn: 'salary',
      operation: 'avg'
    });
    processor.displayPreview(avgSalaryByDept);

    // Example 5: Clean data and export
    console.log('\n🧹 Example 5: Data Cleaning and Export');
    console.log('=' * 50);
    
    // Add some messy data
    const messyData = `id,name,age,department,salary,hire_date
11,,25,Engineering,70000,2022-01-01
12,Test User,,,65000,2022-02-01
13,John Doe,30,Engineering,75000,2020-01-15
14,Duplicate,28,Marketing,,2021-03-20`;
    
    const messyFile = path.join(__dirname, 'messy-data.csv');
    await fs.writeFile(messyFile, messyData);
    
    const cleanResult = await processor.clean(messyFile, {
      removeDuplicates: true,
      fillMissing: 'N/A'
    });
    
    console.log(`Cleaned data: ${cleanResult.originalRows} → ${cleanResult.cleanRows} rows`);
    processor.displayPreview(cleanResult.data);

    // Example 6: Export to different formats
    console.log('\n💾 Example 6: Export Data');
    console.log('=' * 50);
    
    const outputDir = path.join(__dirname, 'output');
    try {
      await fs.mkdir(outputDir, { recursive: true });
    } catch (e) {
      // Directory already exists
    }
    
    // Export engineers to JSON
    await processor.saveJSON(engineers, path.join(outputDir, 'engineers.json'));
    console.log('✅ Engineers exported to JSON');
    
    // Export salary summary to CSV
    await processor.saveCSV(avgSalaryByDept, path.join(outputDir, 'salary-by-dept.csv'));
    console.log('✅ Salary summary exported to CSV');

    // Example 7: Sample data
    console.log('\n🎲 Example 7: Random Sample');
    console.log('=' * 50);
    const sample = await processor.sample(sampleFile, { size: 3 });
    console.log('Random sample of 3 employees:');
    processor.displayPreview(sample);

    console.log('\n🎉 All examples completed successfully!');
    console.log('\nGenerated files:');
    console.log(`  📄 ${sampleFile}`);
    console.log(`  📄 ${messyFile}`);
    console.log(`  📁 ${outputDir}/`);

  } catch (error) {
    console.error('❌ Error running examples:', error.message);
    console.error(error.stack);
  }
}

// Custom demonstration functions
async function demonstrateFiltering() {
  console.log('\n🔍 Advanced Filtering Examples');
  console.log('=' * 50);
  
  const processor = new CSVProcessor();
  const sampleFile = await createSampleData();
  const data = await processor.loadCSV(sampleFile);
  
  // Multiple filter examples
  const examples = [
    {
      description: 'Employees older than 30',
      filter: row => processor.operators.gt(row.age, '30')
    },
    {
      description: 'High earners (salary >= 70000)',
      filter: row => processor.operators.gte(row.salary, '70000')
    },
    {
      description: 'Names containing "John"',
      filter: row => processor.operators.contains(row.name, 'John')
    },
    {
      description: 'Hired in 2021',
      filter: row => processor.operators.contains(row.hire_date, '2021')
    }
  ];
  
  examples.forEach(({ description, filter }) => {
    const filtered = data.filter(filter);
    console.log(`\n${description}: ${filtered.length} employees`);
    if (filtered.length > 0) {
      processor.displayPreview(filtered, 3);
    }
  });
}

async function demonstrateAggregations() {
  console.log('\n🧮 Advanced Aggregation Examples');
  console.log('=' * 50);
  
  const processor = new CSVProcessor();
  const sampleFile = await createSampleData();
  
  const aggregations = [
    { groupBy: 'department', aggColumn: 'salary', operation: 'sum' },
    { groupBy: 'department', aggColumn: 'age', operation: 'avg' },
    { groupBy: 'department', aggColumn: 'salary', operation: 'count' },
    { groupBy: 'department', aggColumn: 'salary', operation: 'min' },
    { groupBy: 'department', aggColumn: 'salary', operation: 'max' }
  ];
  
  for (const agg of aggregations) {
    const result = await processor.aggregate(sampleFile, agg);
    console.log(`\n${agg.operation.toUpperCase()} of ${agg.aggColumn} by ${agg.groupBy}:`);
    processor.displayPreview(result);
  }
}

// Run examples if this file is executed directly
if (require.main === module) {
  runExamples()
    .then(() => demonstrateFiltering())
    .then(() => demonstrateAggregations())
    .catch(console.error);
}

module.exports = {
  createSampleData,
  runExamples,
  demonstrateFiltering,
  demonstrateAggregations
};