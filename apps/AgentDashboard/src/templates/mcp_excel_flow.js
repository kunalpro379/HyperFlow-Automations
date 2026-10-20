export const MCP_EXCEL_TEMPLATE = {
  nodes: [
    {
      id: 'mcp_excel_tpl_1',
      type: 'customNode',
      position: { x: 50, y: 220 },
      data: {
        label: 'Trigger Event',
        type: 'trigger',
        icon: 'Webhook',
        color: '#10b981',
        desc: 'Triggers the enterprise Invoice Audit & SQL-to-Excel automation',
        outputVar: 'trigger_event'
      }
    },
    {
      id: 'mcp_excel_tpl_2',
      type: 'customNode',
      position: { x: 340, y: 120 },
      data: {
        label: 'Query Invoices (SSMS)',
        type: 'database',
        icon: 'Database',
        color: '#ea580c',
        desc: 'Fetch pending invoices from Kunal_DB.dbo.Invoices',
        connection_string: 'DRIVER={ODBC Driver 17 for SQL Server};SERVER=localhost\\SQLEXPRESS;DATABASE=Kunal_DB;Trusted_Connection=yes;',
        operation: 'execute_script',
        query: 'SELECT Invoice_No, Invoice_Date, Commission_Month, Company_Name, Vendor_Name, Amount_Before_GST, CGST, SGST, IGST, Total_Tax, TotalAmount, Processing_Status FROM Kunal_DB.dbo.Invoices WHERE Processing_Status IS NULL OR Processing_Status = \'Pending\'',
        outputVar: 'invoice_records'
      }
    },
    {
      id: 'mcp_excel_tpl_3',
      type: 'customNode',
      position: { x: 340, y: 340 },
      data: {
        label: 'Excel MCP Server',
        type: 'mcp_tool',
        icon: 'FileSpreadsheet',
        color: '#107c41',
        desc: 'sbroenne/mcp-server-excel automation for workbooks, tables, formulas & sheets',
        mcpServer: 'excel',
        outputVar: 'excel_tools'
      }
    },
    {
      id: 'mcp_excel_tpl_4',
      type: 'customNode',
      position: { x: 680, y: 200 },
      data: {
        label: 'Excel Audit AI Agent',
        type: 'chain',
        icon: 'Sparkles',
        color: '#8b5cf6',
        desc: 'Autonomously builds audit spreadsheet, injects tax verification formulas, and saves to destination',
        provider: 'groq',
        model: 'openai/gpt-oss-20b',
        useMCP: true,
        mcpServer: 'excel',
        systemPrompt: `You are an expert Enterprise Excel Automation Agent powered by the haris-musa/excel-mcp-server (v2.0.0) Model Context Protocol suite.

You have access to ALL 42 production Excel tools:
- Workbooks: create_workbook, describe_workbook, set_workbook_settings, list_workbooks, export_workbook, import_workbook
- Sheets: describe_sheet, create_sheet, rename_sheet, copy_sheet, delete_sheet, insert_rows_or_columns, delete_rows_or_columns
- Cells: write_range, read_range, clear_range, copy_range, sort_range, transform_range, find_cells, replace_cells
- Formatting: format_range, merge_cells, set_sheet_layout, add_conditional_format, add_data_validation
- Objects: set_table, create_chart, create_pivot_table, add_slicer, insert_image, add_sparklines
- Human-in-the-Loop: ask_human (invoke whenever data is missing, ambiguous, or confirmation is needed)

INSTRUCTIONS:
1. Target Excel Destination: Use the specified filePath: "Invoices_Audit_SEP26.xlsx".
2. If the workbook does not exist, use create_workbook with sheet name "Invoices_Audit" or create_sheet.
3. Write column headers in row 1 via write_range:
   ["Invoice_No", "Vendor_Name", "Amount_Before_GST", "CGST", "SGST", "IGST", "Formula_Total_Tax", "Formula_Total_Amount", "DB_Total_Amount", "Audit_Status"]
4. Write each invoice row with write_range starting from row 2.
5. In the "Formula_Total_Tax" column, write formula: =D2+E2+F2.
6. In the "Formula_Total_Amount" column, write formula: =C2+G2.
7. In the "Audit_Status" column, write formula: =IF(H2=I2, "VERIFIED", "FLAG_MISMATCH").
8. Format headers with format_range (e.g. style: { bold: true, fill_color: "D9E1F2" }) or turn the range into an official Excel table via set_table.
9. If you need any missing detail or clarification from the human, call the 'ask_human' tool immediately.`,
        prompt: `Audit and export the invoice records from Kunal_DB into Excel file "Invoices_Audit_SEP26.xlsx":
Records: [invoice_records]

Tasks:
1. Create or open "Invoices_Audit_SEP26.xlsx" with sheet "Invoices_Audit".
2. Write the formatted header and data rows for each invoice.
3. Apply Excel formulas for Total Tax (=D2+E2+F2), Total Amount (=C2+G2), and Status (=IF(H2=I2, "VERIFIED", "FLAG_MISMATCH")).
4. Format the table styling using format_range or set_table.
5. Provide a summary of the spreadsheet created.`,
        outputVar: 'audit_report'
      }
    },
    {
      id: 'mcp_excel_tpl_5',
      type: 'customNode',
      position: { x: 1040, y: 200 },
      data: {
        label: 'Update DB Status',
        type: 'database',
        icon: 'Database',
        color: '#0284c7',
        desc: 'Mark audited invoices as Processed and Verified in Kunal_DB.dbo.Invoices',
        connection_string: 'DRIVER={ODBC Driver 17 for SQL Server};SERVER=localhost\\SQLEXPRESS;DATABASE=Kunal_DB;Trusted_Connection=yes;',
        operation: 'execute_script',
        query: 'UPDATE Kunal_DB.dbo.Invoices SET Processing_Status = \'Processed\', Bot_Status = \'Audited_In_Excel\', Remarks = \'Excel audit sheet generated with formulas in Invoices_Audit_SEP26.xlsx\', Validation_Datetime = CONVERT(VARCHAR, GETDATE(), 120) WHERE Processing_Status = \'Pending\' OR Processing_Status IS NULL',
        outputVar: 'db_update_result'
      }
    }
  ],
  edges: [
    {
      id: 'e_mcp_excel_1',
      source: 'mcp_excel_tpl_1',
      target: 'mcp_excel_tpl_2',
      type: 'smoothstep',
      data: { bidirectional: false }
    },
    {
      id: 'e_mcp_excel_2',
      source: 'mcp_excel_tpl_1',
      target: 'mcp_excel_tpl_3',
      type: 'smoothstep',
      data: { bidirectional: false }
    },
    {
      id: 'e_mcp_excel_3',
      source: 'mcp_excel_tpl_2',
      target: 'mcp_excel_tpl_4',
      type: 'smoothstep',
      data: { bidirectional: false }
    },
    {
      id: 'e_mcp_excel_4',
      source: 'mcp_excel_tpl_3',
      target: 'mcp_excel_tpl_4',
      type: 'smoothstep',
      data: { bidirectional: false }
    },
    {
      id: 'e_mcp_excel_5',
      source: 'mcp_excel_tpl_4',
      target: 'mcp_excel_tpl_5',
      type: 'smoothstep',
      data: { bidirectional: false }
    }
  ]
};
