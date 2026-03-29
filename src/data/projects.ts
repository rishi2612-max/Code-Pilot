export interface RoadmapStep {
  id: string;
  title: string;
  description: string;
  phase: "setup" | "build" | "integrate" | "deploy";
  estimatedMinutes: number;
}

export interface Project {
  id: string;
  title: string;
  shortTitle: string;
  description: string;
  tags: string[];
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  icon: string; // Lucide icon name
  gradient: string; // tailwind gradient classes
  roadmap: RoadmapStep[];
}

export const BUILT_IN_PROJECTS: Project[] = [
  {
    id: "aws-glue-redshift-pipeline",
    title: "Building a Scalable Data Ingestion Pipeline using AWS Glue and Amazon Redshift",
    shortTitle: "AWS Glue + Redshift Pipeline",
    description:
      "Design and implement an end-to-end data ingestion pipeline that extracts raw data, transforms it using AWS Glue ETL jobs, and loads it into Amazon Redshift for analytical querying.",
    tags: ["AWS", "ETL", "Python", "Cloud"],
    difficulty: "Advanced",
    icon: "Workflow",
    gradient: "from-orange-500 via-amber-500 to-yellow-500",
    roadmap: [
      {
        id: "aws-1",
        title: "Environment & AWS Setup",
        description:
          "Install AWS CLI, configure IAM user credentials, set up a Python virtual environment, and initialize the project structure.",
        phase: "setup",
        estimatedMinutes: 30,
      },
      {
        id: "aws-2",
        title: "Create S3 Data Lake Buckets",
        description:
          "Create raw and processed S3 buckets using the AWS CLI or Console. Upload sample CSV/JSON datasets to the raw bucket.",
        phase: "setup",
        estimatedMinutes: 20,
      },
      {
        id: "aws-3",
        title: "Define the Glue Data Catalog",
        description:
          "Use AWS Glue Crawler to automatically catalog your raw data. Understand databases, tables, and schemas in the Glue Data Catalog.",
        phase: "build",
        estimatedMinutes: 25,
      },
      {
        id: "aws-4",
        title: "Write the Glue ETL Job (PySpark)",
        description:
          "Write a PySpark script that reads from the Glue Catalog, applies transformations (cleaning, type casting, filtering), and writes output to the processed S3 bucket in Parquet format.",
        phase: "build",
        estimatedMinutes: 45,
      },
      {
        id: "aws-5",
        title: "Provision Amazon Redshift Cluster",
        description:
          "Launch a Redshift cluster (dc2.large single-node for cost efficiency). Configure VPC, security groups, and IAM roles for S3 access.",
        phase: "integrate",
        estimatedMinutes: 30,
      },
      {
        id: "aws-6",
        title: "Create Redshift Tables & COPY Data",
        description:
          "Connect to Redshift using psycopg2 or SQL Workbench. Write DDL to create fact/dimension tables. Use the COPY command to load Parquet data from S3.",
        phase: "integrate",
        estimatedMinutes: 35,
      },
      {
        id: "aws-7",
        title: "Write Analytical Queries",
        description:
          "Run analytical SQL queries on Redshift to derive business insights. Practice window functions, aggregations, and joins across your star schema.",
        phase: "integrate",
        estimatedMinutes: 30,
      },
      {
        id: "aws-8",
        title: "Automate with Glue Triggers & Workflow",
        description:
          "Set up Glue Triggers (scheduled or on-demand) and chain them into a Glue Workflow so the pipeline runs end-to-end automatically.",
        phase: "deploy",
        estimatedMinutes: 25,
      },
      {
        id: "aws-9",
        title: "Monitoring, Logging & Cleanup",
        description:
          "Enable CloudWatch logging for the Glue job. Monitor Redshift query performance. Document the architecture and clean up resources to avoid charges.",
        phase: "deploy",
        estimatedMinutes: 20,
      },
    ],
  },
  {
    id: "retail-bi-warehouse",
    title: "Design and Implementation of Cloud Data Warehouse for Retail Business Intelligence",
    shortTitle: "Retail BI Data Warehouse",
    description:
      "Build a cloud-based data warehouse optimized for retail analytics, including sales, inventory, and customer behavior insights using a star schema design.",
    tags: ["SQL", "Data Modeling", "Cloud", "BI"],
    difficulty: "Intermediate",
    icon: "BarChart3",
    gradient: "from-blue-500 via-cyan-500 to-teal-500",
    roadmap: [
      {
        id: "retail-1",
        title: "Project Planning & Dataset Preparation",
        description:
          "Define business requirements for retail BI. Obtain or generate synthetic retail datasets (sales transactions, products, customers, stores).",
        phase: "setup",
        estimatedMinutes: 25,
      },
      {
        id: "retail-2",
        title: "Design the Star Schema",
        description:
          "Design fact tables (fact_sales) and dimension tables (dim_product, dim_customer, dim_store, dim_date) following Kimball's methodology.",
        phase: "setup",
        estimatedMinutes: 30,
      },
      {
        id: "retail-3",
        title: "Set Up Cloud Database",
        description:
          "Provision a cloud database instance (AWS RDS/Redshift, GCP BigQuery, or Azure SQL). Configure connection credentials and security.",
        phase: "build",
        estimatedMinutes: 25,
      },
      {
        id: "retail-4",
        title: "Implement DDL — Create Tables",
        description:
          "Write and execute SQL DDL statements to create all dimension and fact tables with appropriate data types, constraints, and keys.",
        phase: "build",
        estimatedMinutes: 30,
      },
      {
        id: "retail-5",
        title: "ETL Pipeline — Extract, Transform, Load",
        description:
          "Write Python scripts to read raw CSVs, clean and transform data (handle nulls, normalize values, generate surrogate keys), and load into the warehouse.",
        phase: "build",
        estimatedMinutes: 45,
      },
      {
        id: "retail-6",
        title: "Build BI Queries & Reports",
        description:
          "Write analytical queries: monthly revenue trends, top products by region, customer segmentation, inventory turnover rates.",
        phase: "integrate",
        estimatedMinutes: 35,
      },
      {
        id: "retail-7",
        title: "Visualization Dashboard",
        description:
          "Connect a BI tool (Metabase, Tableau, or Python matplotlib/plotly) to the warehouse and build interactive retail dashboards.",
        phase: "integrate",
        estimatedMinutes: 30,
      },
      {
        id: "retail-8",
        title: "Deploy & Document",
        description:
          "Deploy the pipeline as a scheduled job (cron or cloud scheduler). Write project documentation with architecture diagrams and usage instructions.",
        phase: "deploy",
        estimatedMinutes: 25,
      },
    ],
  },
  {
    id: "covid19-analytics-warehouse",
    title: "Cloud Based Data Warehouse for COVID-19 Data Analytics",
    shortTitle: "COVID-19 Analytics Warehouse",
    description:
      "Build a data warehouse to ingest, store, and analyze COVID-19 datasets from public sources, enabling trend analysis, regional comparisons, and forecasting.",
    tags: ["Python", "SQL", "Analytics", "Cloud"],
    difficulty: "Intermediate",
    icon: "Activity",
    gradient: "from-rose-500 via-pink-500 to-fuchsia-500",
    roadmap: [
      {
        id: "covid-1",
        title: "Data Source Research & Collection",
        description:
          "Identify public COVID-19 datasets (Johns Hopkins CSSE, WHO, Our World in Data). Download CSVs or set up API-based ingestion scripts.",
        phase: "setup",
        estimatedMinutes: 25,
      },
      {
        id: "covid-2",
        title: "Data Exploration & Cleaning (Python)",
        description:
          "Load datasets into Pandas. Explore schema, handle missing values, standardize country/region codes, parse date columns, and merge datasets.",
        phase: "setup",
        estimatedMinutes: 35,
      },
      {
        id: "covid-3",
        title: "Design Warehouse Schema",
        description:
          "Design fact (fact_covid_daily) and dimension (dim_country, dim_date, dim_vaccine) tables. Decide on granularity (daily by country).",
        phase: "build",
        estimatedMinutes: 25,
      },
      {
        id: "covid-4",
        title: "Provision Cloud Warehouse",
        description:
          "Set up a cloud data warehouse instance (BigQuery, Redshift, or Snowflake free trial). Configure IAM, networking, and client connections.",
        phase: "build",
        estimatedMinutes: 25,
      },
      {
        id: "covid-5",
        title: "Create Tables & Load Data",
        description:
          "Execute DDL to create schema. Write Python ETL scripts to load cleaned data into the warehouse using bulk insert or COPY commands.",
        phase: "build",
        estimatedMinutes: 35,
      },
      {
        id: "covid-6",
        title: "Analytical Queries — Trend Analysis",
        description:
          "Write SQL queries for: daily/weekly trends, top-N worst-hit countries, vaccination vs. case correlation, moving averages, growth rates.",
        phase: "integrate",
        estimatedMinutes: 35,
      },
      {
        id: "covid-7",
        title: "Build Visualization Layer",
        description:
          "Create charts (line graphs, heatmaps, choropleth maps) using Python (plotly, folium) or a BI tool connected to the warehouse.",
        phase: "integrate",
        estimatedMinutes: 30,
      },
      {
        id: "covid-8",
        title: "Deploy Pipeline & Documentation",
        description:
          "Schedule automatic data refresh. Deploy dashboards. Write comprehensive project documentation including architecture diagrams.",
        phase: "deploy",
        estimatedMinutes: 25,
      },
    ],
  },
  {
    id: "movie-recommendation-warehouse",
    title: "Movie Recommendation Data Warehouse using SQL and Python",
    shortTitle: "Movie Recommendation Engine",
    description:
      "Build a data warehouse for movie data and implement a recommendation engine using collaborative filtering, combining SQL-based analytics with Python ML models.",
    tags: ["Python", "SQL", "ML", "RecSys"],
    difficulty: "Intermediate",
    icon: "Film",
    gradient: "from-violet-500 via-purple-500 to-indigo-500",
    roadmap: [
      {
        id: "movie-1",
        title: "Dataset Acquisition & Setup",
        description:
          "Download the MovieLens dataset (100K or 1M). Set up Python environment with pandas, scikit-learn, sqlalchemy. Understand the dataset files (ratings, movies, users).",
        phase: "setup",
        estimatedMinutes: 20,
      },
      {
        id: "movie-2",
        title: "Explore & Clean Data (Python)",
        description:
          "Load CSVs into Pandas DataFrames. Explore distributions of ratings, genres, and user activity. Handle missing values and normalize columns.",
        phase: "setup",
        estimatedMinutes: 30,
      },
      {
        id: "movie-3",
        title: "Design Data Warehouse Schema",
        description:
          "Design a star schema: fact_ratings (user, movie, rating, timestamp) with dimensions dim_movie (title, genres, year) and dim_user (age, gender, occupation).",
        phase: "build",
        estimatedMinutes: 25,
      },
      {
        id: "movie-4",
        title: "Create Database & Load Data",
        description:
          "Set up a PostgreSQL/SQLite database. Write DDL to create all tables. Use Python to ETL data from CSVs into the warehouse.",
        phase: "build",
        estimatedMinutes: 30,
      },
      {
        id: "movie-5",
        title: "SQL Analytics — Insights & Reports",
        description:
          "Write analytical queries: top-rated movies, most active users, genre popularity trends, average ratings by demographic.",
        phase: "build",
        estimatedMinutes: 30,
      },
      {
        id: "movie-6",
        title: "Build Recommendation Model (Python)",
        description:
          "Implement collaborative filtering using scikit-learn (KNN-based or matrix factorization with SVD). Train on the ratings data and generate recommendations.",
        phase: "integrate",
        estimatedMinutes: 45,
      },
      {
        id: "movie-7",
        title: "Evaluate & Tune the Model",
        description:
          "Split data into train/test. Evaluate with RMSE and precision@k. Tune hyperparameters and compare with a content-based baseline.",
        phase: "integrate",
        estimatedMinutes: 30,
      },
      {
        id: "movie-8",
        title: "Build a Simple Flask/Streamlit App",
        description:
          "Create a minimal web interface where a user selects a movie and gets recommendations. Connect it to your model and warehouse.",
        phase: "deploy",
        estimatedMinutes: 35,
      },
      {
        id: "movie-9",
        title: "Deploy to Cloud & Document",
        description:
          "Deploy the app (Streamlit Cloud, Heroku, or AWS EC2). Write project documentation including system architecture, model evaluation results, and usage guide.",
        phase: "deploy",
        estimatedMinutes: 25,
      },
    ],
  },
];
