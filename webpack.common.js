const path = require( 'path' );
const HtmlWebpackPlugin = require( "html-webpack-plugin" );
const MiniCssExtractPlugin = require( "mini-css-extract-plugin" );

module.exports = {
  entry: './src/index.ts',
  module: {
    rules: [
      {
        test: /\.tsx?$/,
        use: 'ts-loader',
        exclude: /node_modules/,
      },
      {
        test: /\.css$/i,
        use: [ "style-loader", "css-loader" ],
      },
    ],
  },
  resolve: {
    extensions: [ '.tsx', '.ts', '.js', '.css' ],
  },
  output: {
    filename: 'bundle.js',
    path: path.resolve( __dirname, './dist' ),
  },
  plugins: [
    new HtmlWebpackPlugin( {
      title: 'Menger Sponge',
      // template: 'src/index.html'
    } ),
    new MiniCssExtractPlugin( {
      filename: '[name].css',
    } )
  ],
};