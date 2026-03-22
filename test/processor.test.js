/**
 * CSV Data Processor Tests
 * Unit tests for the CSV data processing functionality
 */

const CSVProcessor = require('../src/index');
const fs = require('fs').promises;
const path = require('path');

describe('CSVProcessor', () => {
  let processor;
  let testDataPath;
  
  beforeEach(async () => {
    processor = new CSVProcessor();
    
    // Create test data
    const testData = `id,name,age,department,salary
1,John Doe,30,Engineering,75000
2,Jane Smith,28,Marketing,65000
3,Bob Johnson,35,Engineering,85000
4,Alice Brown,32,HR,60000
5,Charlie Wilson,29,Marketing,68000`;
    
    testDataPath = path.join(__dirname, 'test-data.csv');
    await fs.writeFile(testDataPath, testData);
  });
  
  afterEach(async () => {
    try {
      await fs.unlink(testDataPath);
    } catch (e) {
      // File might not exist, ignore
    }
  });

  describe('loadCSV', () => {
    test('should load CSV data correctly', async () => {
      const data = await processor.loadCSV(testDataPath);
      
      expect(data).toHaveLength(5);
      expect(data[0]).toEqual({
        id: '1',
        name: 'John Doe',
        age: '30',
        department: 'Engineering',
        salary: '75000'
      });
    });

    test('should handle custom delimiters', async () => {
      const tsvData = `id\tname\tage
1\tJohn\t30
2\tJane\t28`;
      
      const tsvPath = path.join(__dirname, 'test-data.tsv');
      await fs.writeFile(tsvPath, tsvData);
      
      const data = await processor.loadCSV(tsvPath, { delimiter: '\t' });
      
      expect(data).toHaveLength(2);
      expect(data[0]).toEqual({ id: '1', name: 'John', age: '30' });
      
      await fs.unlink(tsvPath);
    });
  });

  describe('analyze', () => {
    test('should analyze CSV data correctly', async () => {
      const analysis = await processor.analyze(testDataPath);
      
      expect(analysis.overview.totalRows).toBe(5);
      expect(analysis.overview.totalColumns).toBe(5);
      expect(analysis.dataTypes.id).toBe('numeric');
      expect(analysis.dataTypes.name).toBe('string');
      expect(analysis.dataTypes.age).toBe('numeric');
      expect(analysis.columns.name.uniqueValues).toBe(5);
    });
  });

  describe('filter', () => {
    test('should filter data by equals operator', async () => {
      const result = await processor.filter(testDataPath, {
        column: 'department',
        operator: 'equals',
        value: 'Engineering'
      });
      
      expect(result.filteredRows).toBe(2);
      expect(result.totalRows).toBe(5);
      expect(result.data.every(row => row.department === 'Engineering')).toBe(true);
    });

    test('should filter data by greater than operator', async () => {
      const result = await processor.filter(testDataPath, {
        column: 'age',
        operator: 'gt',
        value: '30'
      });
      
      expect(result.filteredRows).toBe(2);
      expect(result.data.every(row => Number(row.age) > 30)).toBe(true);
    });

    test('should filter data by contains operator', async () => {
      const result = await processor.filter(testDataPath, {
        column: 'name',
        operator: 'contains',
        value: 'John'
      });
      
      expect(result.filteredRows).toBe(2);
      expect(result.data.every(row => row.name.includes('John'))).toBe(true);
    });
  });

  describe('aggregate', () => {
    test('should aggregate data with sum operation', async () => {
      const result = await processor.aggregate(testDataPath, {
        groupBy: 'department',
        aggColumn: 'salary',
        operation: 'sum'
      });
      
      const engineering = result.find(row => row.department === 'Engineering');
      expect(engineering.sum).toBe(160000); // 75000 + 85000
      
      const marketing = result.find(row => row.department === 'Marketing');
      expect(marketing.sum).toBe(133000); // 65000 + 68000
    });

    test('should aggregate data with avg operation', async () => {
      const result = await processor.aggregate(testDataPath, {
        groupBy: 'department',
        aggColumn: 'age',
        operation: 'avg'
      });
      
      const engineering = result.find(row => row.department === 'Engineering');
      expect(engineering.avg).toBe(32.5); // (30 + 35) / 2
    });

    test('should aggregate data with count operation', async () => {
      const result = await processor.aggregate(testDataPath, {
        groupBy: 'department',
        aggColumn: 'salary',
        operation: 'count'
      });
      
      const engineering = result.find(row => row.department === 'Engineering');
      expect(engineering.count).toBe(2);
      
      const hr = result.find(row => row.department === 'HR');
      expect(hr.count).toBe(1);
    });
  });

  describe('sort', () => {
    test('should sort data in ascending order', async () => {
      const result = await processor.sort(testDataPath, {
        column: 'age'
      });
      
      const ages = result.map(row => Number(row.age));
      expect(ages).toEqual([28, 29, 30, 32, 35]);
    });

    test('should sort data in descending order', async () => {
      const result = await processor.sort(testDataPath, {
        column: 'salary',
        desc: true
      });
      
      const salaries = result.map(row => Number(row.salary));
      expect(salaries).toEqual([85000, 75000, 68000, 65000, 60000]);
    });
  });

  describe('clean', () => {
    test('should remove duplicates', async () => {
      const duplicateData = `id,name,age
1,John,30
2,Jane,28
1,John,30
3,Bob,35`;
      
      const duplicatePath = path.join(__dirname, 'duplicate-data.csv');
      await fs.writeFile(duplicatePath, duplicateData);
      
      const result = await processor.clean(duplicatePath, {
        removeDuplicates: true
      });
      
      expect(result.cleanRows).toBe(3);
      expect(result.originalRows).toBe(4);
      
      await fs.unlink(duplicatePath);
    });

    test('should remove empty rows', async () => {
      const emptyData = `id,name,age
1,John,30
2,,
3,Bob,35
,,`;
      
      const emptyPath = path.join(__dirname, 'empty-data.csv');
      await fs.writeFile(emptyPath, emptyData);
      
      const result = await processor.clean(emptyPath, {
        removeEmpty: true
      });
      
      expect(result.cleanRows).toBe(2);
      
      await fs.unlink(emptyPath);
    });

    test('should fill missing values', async () => {
      const missingData = `id,name,age
1,John,30
2,,28
3,Bob,`;
      
      const missingPath = path.join(__dirname, 'missing-data.csv');
      await fs.writeFile(missingPath, missingData);
      
      const result = await processor.clean(missingPath, {
        fillMissing: 'N/A'
      });
      
      expect(result.data[1].name).toBe('N/A');
      expect(result.data[2].age).toBe('N/A');
      
      await fs.unlink(missingPath);
    });
  });

  describe('sample', () => {
    test('should extract sample by size', async () => {
      const result = await processor.sample(testDataPath, {
        size: 3
      });
      
      expect(result).toHaveLength(3);
    });

    test('should extract sample by percentage', async () => {
      const result = await processor.sample(testDataPath, {
        percentage: 40
      });
      
      expect(result).toHaveLength(2); // 40% of 5 rows = 2 rows
    });

    test('should return all data if sample size exceeds data length', async () => {
      const result = await processor.sample(testDataPath, {
        size: 10
      });
      
      expect(result).toHaveLength(5);
    });
  });

  describe('utility methods', () => {
    test('should remove duplicates correctly', () => {
      const data = [
        { id: 1, name: 'John' },
        { id: 2, name: 'Jane' },
        { id: 1, name: 'John' },
        { id: 3, name: 'Bob' }
      ];
      
      const result = processor.removeDuplicates(data);
      expect(result).toHaveLength(3);
    });

    test('should calculate median correctly', () => {
      expect(processor.calculateMedian([1, 2, 3, 4, 5])).toBe(3);
      expect(processor.calculateMedian([1, 2, 3, 4])).toBe(2.5);
      expect(processor.calculateMedian([5])).toBe(5);
    });

    test('should detect dates correctly', () => {
      expect(processor.isDate('2023-01-01')).toBe(true);
      expect(processor.isDate('January 1, 2023')).toBe(true);
      expect(processor.isDate('not a date')).toBe(false);
      expect(processor.isDate('123')).toBe(false);
    });

    test('should format file size correctly', () => {
      expect(processor.formatFileSize(0)).toBe('0 B');
      expect(processor.formatFileSize(1024)).toBe('1.0 KB');
      expect(processor.formatFileSize(1048576)).toBe('1.0 MB');
      expect(processor.formatFileSize(512)).toBe('512.0 B');
    });

    test('should escape XML correctly', () => {
      expect(processor.escapeXML('Hello & "World"')).toBe('Hello &amp; &quot;World&quot;');
      expect(processor.escapeXML('<tag>content</tag>')).toBe('&lt;tag&gt;content&lt;/tag&gt;');
    });
  });

  describe('operators', () => {
    test('should test all operators correctly', () => {
      expect(processor.operators.equals('test', 'test')).toBe(true);
      expect(processor.operators.equals('test', 'TEST')).toBe(false);
      
      expect(processor.operators['not-equals']('test', 'other')).toBe(true);
      expect(processor.operators['not-equals']('test', 'test')).toBe(false);
      
      expect(processor.operators.gt('10', '5')).toBe(true);
      expect(processor.operators.gt('5', '10')).toBe(false);
      
      expect(processor.operators.gte('10', '10')).toBe(true);
      expect(processor.operators.gte('10', '5')).toBe(true);
      
      expect(processor.operators.lt('5', '10')).toBe(true);
      expect(processor.operators.lt('10', '5')).toBe(false);
      
      expect(processor.operators.lte('5', '5')).toBe(true);
      expect(processor.operators.lte('5', '10')).toBe(true);
      
      expect(processor.operators.contains('Hello World', 'World')).toBe(true);
      expect(processor.operators.contains('Hello World', 'world')).toBe(true);
      expect(processor.operators.contains('Hello World', 'xyz')).toBe(false);
      
      expect(processor.operators['not-contains']('Hello World', 'xyz')).toBe(true);
      expect(processor.operators['not-contains']('Hello World', 'World')).toBe(false);
      
      expect(processor.operators['starts-with']('Hello World', 'Hello')).toBe(true);
      expect(processor.operators['starts-with']('Hello World', 'hello')).toBe(true);
      expect(processor.operators['starts-with']('Hello World', 'World')).toBe(false);
      
      expect(processor.operators['ends-with']('Hello World', 'World')).toBe(true);
      expect(processor.operators['ends-with']('Hello World', 'world')).toBe(true);
      expect(processor.operators['ends-with']('Hello World', 'Hello')).toBe(false);
    });
  });
});