# CSV Data Processor 📊

[![npm version](https://badge.fury.io/js/csv-data-processor.svg)](https://badge.fury.io/js/csv-data-processor)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js Version](https://img.shields.io/badge/node.js-%3E%3D14.0.0-brightgreen)](https://nodejs.org/)
[![GitHub issues](https://img.shields.io/github/issues/intruderfr/csv-data-processor)](https://github.com/intruderfr/csv-data-processor/issues)

A powerful Node.js CLI tool for processing, analyzing, and transforming CSV data with advanced filtering, aggregation, and export capabilities. Perfect for data analysts, developers, and anyone working with CSV datasets.

## ✨ Features

- 🔍 **Data Analysis**: Statistical summaries, column profiling, and data quality checks
- 🔄 **Data Transformation**: Filter, sort, group, and aggregate data with ease
- 📊 **Export Options**: JSON, XML, SQL INSERT statements, and formatted CSV
- 🎯 **Advanced Filtering**: Column-based filters with multiple operators
- 📈 **Aggregations**: SUM, AVG, COUNT, MIN, MAX by groups
- 🧹 **Data Cleaning**: Remove duplicates, handle missing values
- 🚀 **Performance**: Streams large files efficiently
- 💻 **CLI Interface**: Interactive and command-line modes

## 🚀 Quick Start

### Installation

```bash
# Global installation
npm install -g csv-data-processor

# Local installation
npm install csv-data-processor
```

### Basic Usage

```bash
# Analyze a CSV file
csv-processor analyze data.csv

# Filter data
csv-processor filter data.csv --column age --operator gte --value 25

# Convert to JSON
csv-processor convert data.csv --format json --output results.json

# Interactive mode
csv-processor interactive data.csv
```

## 📋 Commands

### `analyze`
Generate comprehensive data analysis and statistics:

```bash
csv-processor analyze sales_data.csv
```

**Output includes:**
- Row and column counts
- Data types detection
- Missing value analysis
- Numerical column statistics
- Unique value counts

### `filter`
Filter data based on column conditions:

```bash
# Filter by age >= 25
csv-processor filter users.csv --column age --operator gte --value 25

# Filter by name contains "John"
csv-processor filter users.csv --column name --operator contains --value "John"

# Multiple filters
csv-processor filter data.csv -c age -o gte -v 25 -c status -o equals -v "active"
```

**Available operators:** `equals`, `not-equals`, `gt`, `gte`, `lt`, `lte`, `contains`, `not-contains`, `starts-with`, `ends-with`

### `aggregate`
Group and aggregate data:

```bash
# Sum sales by region
csv-processor aggregate sales.csv --group-by region --agg-column revenue --operation sum

# Average age by department
csv-processor aggregate employees.csv -g department -c age -o avg
```

**Aggregation operations:** `sum`, `avg`, `count`, `min`, `max`

### `sort`
Sort data by columns:

```bash
# Sort by age ascending
csv-processor sort users.csv --column age

# Sort by name descending
csv-processor sort users.csv --column name --desc

# Multi-column sort
csv-processor sort data.csv -c age -c name --desc
```

### `convert`
Convert to different formats:

```bash
# Convert to JSON
csv-processor convert data.csv --format json --output data.json

# Convert to XML
csv-processor convert data.csv --format xml --output data.xml

# Generate SQL INSERT statements
csv-processor convert data.csv --format sql --table users --output insert.sql
```

### `clean`
Clean and deduplicate data:

```bash
# Remove duplicate rows
csv-processor clean data.csv --remove-duplicates

# Remove rows with missing values
csv-processor clean data.csv --remove-empty

# Fill missing values
csv-processor clean data.csv --fill-missing "N/A"
```

### `sample`
Extract random samples:

```bash
# Get 100 random rows
csv-processor sample large_data.csv --size 100

# Get 10% sample
csv-processor sample large_data.csv --percentage 10
```

### `interactive`
Launch interactive mode for exploratory analysis:

```bash
csv-processor interactive data.csv
```

## 📊 Usage Examples

### Sales Data Analysis
```bash
# Load sales data and get overview
csv-processor analyze sales_2024.csv

# Filter high-value transactions
csv-processor filter sales_2024.csv --column amount --operator gte --value 1000

# Calculate total revenue by region
csv-processor aggregate sales_2024.csv --group-by region --agg-column amount --operation sum

# Export filtered results to JSON
csv-processor filter sales_2024.csv -c amount -o gte -v 1000 --format json --output high_value_sales.json
```

### Customer Data Processing
```bash
# Remove duplicate customers
csv-processor clean customers.csv --remove-duplicates --output clean_customers.csv

# Find customers from specific cities
csv-processor filter customers.csv --column city --operator contains --value "New York"

# Sort by registration date
csv-processor sort customers.csv --column registration_date --desc
```

### Log File Analysis
```bash
# Analyze web server logs (CSV format)
csv-processor analyze access_logs.csv

# Filter 404 errors
csv-processor filter access_logs.csv --column status_code --operator equals --value 404

# Count requests by hour
csv-processor aggregate access_logs.csv --group-by hour --agg-column requests --operation count
```

## 🛠️ Programmatic Usage

```javascript
const { CSVProcessor } = require('csv-data-processor');

const processor = new CSVProcessor();

// Load and analyze data
async function processData() {
  const data = await processor.loadCSV('data.csv');
  const analysis = processor.analyze(data);
  console.log(analysis);

  // Filter data
  const filtered = processor.filter(data, {
    column: 'age',
    operator: 'gte',
    value: 25
  });

  // Export results
  await processor.exportJSON(filtered, 'results.json');
}

processData().catch(console.error);
```

## 📁 Input/Output Formats

### Supported Input
- CSV files with any delimiter
- TSV (Tab-separated values)
- Files with custom separators

### Export Formats
- **JSON**: Structured data arrays
- **XML**: Hierarchical XML format
- **SQL**: INSERT statements for database import
- **CSV**: Clean, formatted CSV output
- **Table**: Console-formatted tables

## ⚡ Performance

- **Memory Efficient**: Streams large files without loading entirely into memory
- **Fast Processing**: Optimized algorithms for data operations
- **Large File Support**: Handles files with millions of rows
- **Progress Indicators**: Visual feedback for long operations

## 🔧 Configuration

Create a `.csvprocessor.json` config file for default settings:

```json
{
  "defaultDelimiter": ",",
  "defaultEncoding": "utf8",
  "outputFormat": "csv",
  "maxDisplayRows": 50,
  "dateFormat": "YYYY-MM-DD",
  "numberPrecision": 2
}
```

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👨‍💻 Author

**Aslam Ahamed**
- GitHub: [@intruderfr](https://github.com/intruderfr)
- Email: aslamahamed47@gmail.com
- LinkedIn: [aslam-ahamed](https://linkedin.com/in/aslam-ahamed)

---

⭐ **Star this repository if you find it useful!**