/**
 * CSV Data Processor - Main Module
 * A comprehensive tool for CSV data processing and analysis
 */

const fs = require('fs').promises;
const path = require('path');
const csvParser = require('csv-parser');
const createCsvWriter = require('csv-writer').createObjectCsvWriter;
const { createReadStream, createWriteStream } = require('fs');
const chalk = require('chalk');
const { table } = require('table');
const inquirer = require('inquirer');

class CSVProcessor {
  constructor() {
    this.operators = {
      equals: (a, b) => a === b,
      'not-equals': (a, b) => a !== b,
      gt: (a, b) => Number(a) > Number(b),
      gte: (a, b) => Number(a) >= Number(b),
      lt: (a, b) => Number(a) < Number(b),
      lte: (a, b) => Number(a) <= Number(b),
      contains: (a, b) => String(a).toLowerCase().includes(String(b).toLowerCase()),
      'not-contains': (a, b) => !String(a).toLowerCase().includes(String(b).toLowerCase()),
      'starts-with': (a, b) => String(a).toLowerCase().startsWith(String(b).toLowerCase()),
      'ends-with': (a, b) => String(a).toLowerCase().endsWith(String(b).toLowerCase())
    };
  }

  /**
   * Load CSV file and return parsed data
   */
  async loadCSV(filePath, options = {}) {
    return new Promise((resolve, reject) => {
      const data = [];
      const delimiter = options.delimiter || ',';
      
      createReadStream(filePath)
        .pipe(csvParser({ separator: delimiter }))
        .on('data', (row) => data.push(row))
        .on('end', () => resolve(data))
        .on('error', reject);
    });
  }

  /**
   * Analyze CSV data and return comprehensive statistics
   */
  async analyze(filePath, options = {}) {
    const data = await this.loadCSV(filePath, options);
    const columns = Object.keys(data[0] || {});
    
    const analysis = {
      overview: {
        totalRows: data.length,
        totalColumns: columns.length,
        fileSize: await this.getFileSize(filePath)
      },
      columns: {},
      dataTypes: {},
      missingValues: {},
      uniqueValues: {}
    };

    // Analyze each column
    columns.forEach(column => {
      const values = data.map(row => row[column]);
      const nonEmptyValues = values.filter(v => v !== '' && v != null);
      const numericValues = nonEmptyValues.filter(v => !isNaN(Number(v)));
      
      analysis.columns[column] = {
        totalValues: values.length,
        nonEmptyValues: nonEmptyValues.length,
        emptyValues: values.length - nonEmptyValues.length,
        uniqueValues: new Set(nonEmptyValues).size
      };
      
      // Data type detection
      if (numericValues.length === nonEmptyValues.length && nonEmptyValues.length > 0) {
        analysis.dataTypes[column] = 'numeric';
        const numbers = numericValues.map(Number);
        analysis.columns[column].statistics = {
          min: Math.min(...numbers),
          max: Math.max(...numbers),
          avg: numbers.reduce((a, b) => a + b, 0) / numbers.length,
          median: this.calculateMedian(numbers)
        };
      } else if (nonEmptyValues.some(v => this.isDate(v))) {
        analysis.dataTypes[column] = 'date';
      } else {
        analysis.dataTypes[column] = 'string';
        analysis.columns[column].maxLength = Math.max(...nonEmptyValues.map(v => String(v).length));
        analysis.columns[column].avgLength = nonEmptyValues.reduce((sum, v) => sum + String(v).length, 0) / nonEmptyValues.length;
      }
      
      analysis.missingValues[column] = analysis.columns[column].emptyValues;
      analysis.uniqueValues[column] = analysis.columns[column].uniqueValues;
    });
    
    return analysis;
  }

  /**
   * Filter data based on conditions
   */
  async filter(filePath, options) {
    const data = await this.loadCSV(filePath, options);
    const { column, operator, value } = options;
    
    if (!this.operators[operator]) {
      throw new Error(`Unknown operator: ${operator}`);
    }
    
    const filteredData = data.filter(row => {
      return this.operators[operator](row[column], value);
    });
    
    return {
      data: filteredData,
      totalRows: data.length,
      filteredRows: filteredData.length
    };
  }

  /**
   * Aggregate data by groups
   */
  async aggregate(filePath, options) {
    const data = await this.loadCSV(filePath, options);
    const { groupBy, aggColumn, operation } = options;
    
    const groups = {};
    
    data.forEach(row => {
      const groupValue = row[groupBy];
      if (!groups[groupValue]) {
        groups[groupValue] = [];
      }
      groups[groupValue].push(Number(row[aggColumn]) || 0);
    });
    
    const result = Object.keys(groups).map(group => {
      const values = groups[group];
      let aggregatedValue;
      
      switch (operation) {
        case 'sum':
          aggregatedValue = values.reduce((a, b) => a + b, 0);
          break;
        case 'avg':
          aggregatedValue = values.reduce((a, b) => a + b, 0) / values.length;
          break;
        case 'count':
          aggregatedValue = values.length;
          break;
        case 'min':
          aggregatedValue = Math.min(...values);
          break;
        case 'max':
          aggregatedValue = Math.max(...values);
          break;
        default:
          throw new Error(`Unknown operation: ${operation}`);
      }
      
      return {
        [groupBy]: group,
        [operation]: aggregatedValue
      };
    });
    
    return result;
  }

  /**
   * Sort data by column
   */
  async sort(filePath, options) {
    const data = await this.loadCSV(filePath, options);
    const { column, desc } = options;
    
    return data.sort((a, b) => {
      let aVal = a[column];
      let bVal = b[column];
      
      // Try numeric comparison first
      if (!isNaN(Number(aVal)) && !isNaN(Number(bVal))) {
        aVal = Number(aVal);
        bVal = Number(bVal);
      }
      
      if (desc) {
        return aVal < bVal ? 1 : aVal > bVal ? -1 : 0;
      }
      return aVal > bVal ? 1 : aVal < bVal ? -1 : 0;
    });
  }

  /**
   * Convert CSV to different formats
   */
  async convert(filePath, options) {
    const data = await this.loadCSV(filePath, options);
    const { format, output } = options;
    
    switch (format.toLowerCase()) {
      case 'json':
        await this.saveJSON(data, output);
        break;
      case 'xml':
        await this.saveXML(data, output);
        break;
      case 'sql':
        await this.saveSQL(data, output, options.table || 'data');
        break;
      default:
        throw new Error(`Unsupported format: ${format}`);
    }
  }

  /**
   * Clean data - remove duplicates, empty rows, etc.
   */
  async clean(filePath, options) {
    const data = await this.loadCSV(filePath, options);
    let cleanData = [...data];
    const originalRows = data.length;
    
    if (options.removeDuplicates) {
      cleanData = this.removeDuplicates(cleanData);
    }
    
    if (options.removeEmpty) {
      cleanData = cleanData.filter(row => {
        return Object.values(row).some(value => value !== '' && value != null);
      });
    }
    
    if (options.fillMissing) {
      cleanData = cleanData.map(row => {
        const newRow = { ...row };
        Object.keys(newRow).forEach(key => {
          if (newRow[key] === '' || newRow[key] == null) {
            newRow[key] = options.fillMissing;
          }
        });
        return newRow;
      });
    }
    
    return {
      data: cleanData,
      originalRows,
      cleanRows: cleanData.length
    };
  }

  /**
   * Extract random sample from data
   */
  async sample(filePath, options) {
    const data = await this.loadCSV(filePath, options);
    let sampleSize;
    
    if (options.percentage) {
      sampleSize = Math.floor(data.length * (options.percentage / 100));
    } else {
      sampleSize = options.size;
    }
    
    if (sampleSize >= data.length) {
      return data;
    }
    
    const shuffled = [...data].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, sampleSize);
  }

  /**
   * Interactive mode for data exploration
   */
  async interactive(filePath, options) {
    const data = await this.loadCSV(filePath, options);
    const columns = Object.keys(data[0] || {});
    
    console.log(chalk.cyan(`\n📊 Loaded ${data.length} rows with ${columns.length} columns`));
    console.log(chalk.gray(`Columns: ${columns.join(', ')}\n`));
    
    while (true) {
      const { action } = await inquirer.prompt([
        {
          type: 'list',
          name: 'action',
          message: 'What would you like to do?',
          choices: [
            { name: '📊 View data preview', value: 'preview' },
            { name: '📈 Show column statistics', value: 'stats' },
            { name: '🔍 Filter data', value: 'filter' },
            { name: '📋 Sort data', value: 'sort' },
            { name: '🧮 Aggregate data', value: 'aggregate' },
            { name: '💾 Export data', value: 'export' },
            { name: '❌ Exit', value: 'exit' }
          ]
        }
      ]);
      
      if (action === 'exit') break;
      
      try {
        await this.handleInteractiveAction(action, data, columns);
      } catch (error) {
        console.error(chalk.red('Error:'), error.message);
      }
    }
  }

  /**
   * Handle interactive mode actions
   */
  async handleInteractiveAction(action, data, columns) {
    switch (action) {
      case 'preview':
        this.displayPreview(data);
        break;
        
      case 'stats':
        const analysis = await this.analyzeData(data);
        this.displayAnalysis(analysis);
        break;
        
      case 'filter':
        const filterOptions = await this.promptFilterOptions(columns);
        const filtered = data.filter(row => 
          this.operators[filterOptions.operator](row[filterOptions.column], filterOptions.value)
        );
        console.log(chalk.green(`\n✓ Filtered to ${filtered.length} rows`));
        this.displayPreview(filtered);
        break;
        
      case 'sort':
        const { column, desc } = await inquirer.prompt([
          {
            type: 'list',
            name: 'column',
            message: 'Select column to sort by:',
            choices: columns
          },
          {
            type: 'confirm',
            name: 'desc',
            message: 'Sort in descending order?',
            default: false
          }
        ]);
        
        const sorted = [...data].sort((a, b) => {
          let aVal = a[column];
          let bVal = b[column];
          
          if (!isNaN(Number(aVal)) && !isNaN(Number(bVal))) {
            aVal = Number(aVal);
            bVal = Number(bVal);
          }
          
          if (desc) {
            return aVal < bVal ? 1 : aVal > bVal ? -1 : 0;
          }
          return aVal > bVal ? 1 : aVal < bVal ? -1 : 0;
        });
        
        console.log(chalk.green(`\n✓ Sorted by ${column}`));
        this.displayPreview(sorted);
        break;
        
      case 'export':
        const exportOptions = await this.promptExportOptions();
        await this.exportData(data, exportOptions);
        console.log(chalk.green(`\n✓ Exported to ${exportOptions.filename}`));
        break;
    }
  }

  /**
   * Display data preview in table format
   */
  displayPreview(data, maxRows = 10) {
    if (!data || data.length === 0) {
      console.log(chalk.yellow('No data to display'));
      return;
    }
    
    const preview = data.slice(0, maxRows);
    const columns = Object.keys(preview[0]);
    
    const tableData = [
      columns, // Header
      ...preview.map(row => columns.map(col => String(row[col] || '')))
    ];
    
    console.log('\n' + table(tableData));
    
    if (data.length > maxRows) {
      console.log(chalk.gray(`... and ${data.length - maxRows} more rows`));
    }
  }

  /**
   * Display analysis results
   */
  displayAnalysis(analysis) {
    console.log(chalk.cyan('\n📊 Data Analysis Results\n'));
    
    console.log(chalk.bold('Overview:'));
    console.log(`  Total Rows: ${analysis.overview.totalRows.toLocaleString()}`);
    console.log(`  Total Columns: ${analysis.overview.totalColumns}`);
    console.log(`  File Size: ${this.formatFileSize(analysis.overview.fileSize)}\n`);
    
    console.log(chalk.bold('Column Analysis:'));
    Object.entries(analysis.columns).forEach(([column, stats]) => {
      console.log(`  ${chalk.cyan(column)}:`);
      console.log(`    Type: ${analysis.dataTypes[column]}`);
      console.log(`    Non-empty: ${stats.nonEmptyValues} (${((stats.nonEmptyValues / stats.totalValues) * 100).toFixed(1)}%)`);
      console.log(`    Unique: ${stats.uniqueValues}`);
      
      if (stats.statistics) {
        console.log(`    Min: ${stats.statistics.min}`);
        console.log(`    Max: ${stats.statistics.max}`);
        console.log(`    Average: ${stats.statistics.avg.toFixed(2)}`);
        console.log(`    Median: ${stats.statistics.median}`);
      }
      console.log('');
    });
  }

  // Utility methods
  removeDuplicates(data) {
    const seen = new Set();
    return data.filter(row => {
      const key = JSON.stringify(row);
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }

  calculateMedian(numbers) {
    const sorted = [...numbers].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 0
      ? (sorted[mid - 1] + sorted[mid]) / 2
      : sorted[mid];
  }

  isDate(value) {
    return !isNaN(Date.parse(value));
  }

  async getFileSize(filePath) {
    try {
      const stats = await fs.stat(filePath);
      return stats.size;
    } catch {
      return 0;
    }
  }

  formatFileSize(bytes) {
    const sizes = ['B', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 B';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
  }

  // Export methods
  async saveData(data, filePath, format = 'csv') {
    switch (format.toLowerCase()) {
      case 'json':
        await this.saveJSON(data, filePath);
        break;
      case 'xml':
        await this.saveXML(data, filePath);
        break;
      case 'csv':
        await this.saveCSV(data, filePath);
        break;
      default:
        throw new Error(`Unsupported format: ${format}`);
    }
  }

  async saveJSON(data, filePath) {
    await fs.writeFile(filePath, JSON.stringify(data, null, 2));
  }

  async saveXML(data, filePath) {
    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n<data>\n';
    data.forEach(row => {
      xml += '  <row>\n';
      Object.entries(row).forEach(([key, value]) => {
        xml += `    <${key}>${this.escapeXML(value)}</${key}>\n`;
      });
      xml += '  </row>\n';
    });
    xml += '</data>';
    await fs.writeFile(filePath, xml);
  }

  async saveCSV(data, filePath) {
    if (!data.length) return;
    
    const columns = Object.keys(data[0]);
    const csvWriter = createCsvWriter({
      path: filePath,
      header: columns.map(col => ({ id: col, title: col }))
    });
    
    await csvWriter.writeRecords(data);
  }

  async saveSQL(data, filePath, tableName) {
    if (!data.length) return;
    
    const columns = Object.keys(data[0]);
    let sql = '';
    
    data.forEach(row => {
      const values = columns.map(col => `'${String(row[col]).replace(/'/g, "''")}'`);
      sql += `INSERT INTO ${tableName} (${columns.join(', ')}) VALUES (${values.join(', ')});\n`;
    });
    
    await fs.writeFile(filePath, sql);
  }

  escapeXML(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  async promptFilterOptions(columns) {
    return await inquirer.prompt([
      {
        type: 'list',
        name: 'column',
        message: 'Select column to filter:',
        choices: columns
      },
      {
        type: 'list',
        name: 'operator',
        message: 'Select filter operator:',
        choices: Object.keys(this.operators)
      },
      {
        type: 'input',
        name: 'value',
        message: 'Enter filter value:'
      }
    ]);
  }

  async promptExportOptions() {
    return await inquirer.prompt([
      {
        type: 'list',
        name: 'format',
        message: 'Select export format:',
        choices: ['csv', 'json', 'xml']
      },
      {
        type: 'input',
        name: 'filename',
        message: 'Enter filename:',
        default: 'export'
      }
    ]);
  }
}

module.exports = CSVProcessor;